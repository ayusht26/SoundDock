use reqwest::Client;
use scraper::{Html, Selector};
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Sound {
    pub id: String,
    pub title: String,
    pub mp3_url: String,
    pub page_url: String,
}

fn make_client() -> Result<Client, String> {
    Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
        .build()
        .map_err(|e| e.to_string())
}

async fn fetch_html(client: &Client, url: &str) -> Option<String> {
    client.get(url).send().await.ok()?.text().await.ok()
}

#[tauri::command]
async fn search_sounds(query: String) -> Result<Vec<Sound>, String> {
    let client = make_client()?;
    let encoded = urlencoding::encode(&query);

    // Try new URL first, then legacy
    let urls = [
        format!("https://www.myinstants.com/en/search/?name={}", encoded),
        format!("https://www.myinstants.com/search/?name={}", encoded),
    ];

    for url in &urls {
        if let Some(html) = fetch_html(&client, url).await {
            let sounds = parse_sounds(&html);
            if !sounds.is_empty() {
                return Ok(sounds);
            }
        }
    }

    Ok(vec![])
}

#[tauri::command]
async fn get_trending() -> Result<Vec<Sound>, String> {
    let client = make_client()?;

    let html = fetch_html(&client, "https://www.myinstants.com/")
        .await
        .ok_or_else(|| "Failed to fetch trending sounds".to_string())?;

    let sounds = parse_sounds(&html);
    if sounds.is_empty() {
        return Err("No sounds found — the site structure may have changed".to_string());
    }

    Ok(sounds)
}

fn parse_sounds(html: &str) -> Vec<Sound> {
    let document = Html::parse_document(html);

    // Each sound card is in a div.instant
    let instant_sel = match Selector::parse("div.instant") {
        Ok(s) => s,
        Err(_) => return vec![],
    };

    // Button onclick contains the mp3 path
    let button_sel_primary = Selector::parse("button.small-button").ok();
    let button_sel_fallback = Selector::parse("button[onclick]").ok();

    // Title is in an anchor with class instant-link
    let link_sel = Selector::parse("a.instant-link").ok();

    let mut sounds = Vec::new();

    for instant in document.select(&instant_sel) {
        // Find the mp3 URL from the play button's onclick
        let mp3_path = button_sel_primary
            .as_ref()
            .and_then(|sel| {
                instant
                    .select(sel)
                    .find_map(|btn| btn.value().attr("onclick").and_then(extract_mp3_url))
            })
            .or_else(|| {
                button_sel_fallback.as_ref().and_then(|sel| {
                    instant
                        .select(sel)
                        .find_map(|btn| btn.value().attr("onclick").and_then(extract_mp3_url))
                })
            });

        let mp3_path = match mp3_path {
            Some(p) => p,
            None => continue,
        };

        let mp3_url = if mp3_path.starts_with("http") {
            mp3_path.clone()
        } else {
            format!("https://www.myinstants.com{}", mp3_path)
        };

        // Get title and page URL from the instant-link anchor
        let (title, page_url) = link_sel
            .as_ref()
            .and_then(|sel| instant.select(sel).next())
            .map(|a| {
                let title = a.text().collect::<String>().trim().to_string();
                let href = a.value().attr("href").unwrap_or("");
                let page_url = if href.starts_with("http") {
                    href.to_string()
                } else {
                    format!("https://www.myinstants.com{}", href)
                };
                (title, page_url)
            })
            .unwrap_or_else(|| {
                (
                    "Unknown".to_string(),
                    "https://www.myinstants.com".to_string(),
                )
            });

        // Skip invalid entries
        if title.is_empty() || title == "Unknown" {
            continue;
        }

        let id = format!("mi_{}", md5_short(&mp3_url));
        sounds.push(Sound {
            id,
            title,
            mp3_url,
            page_url,
        });
    }

    sounds
}

fn extract_mp3_url(onclick: &str) -> Option<String> {
    // onclick format: play('/media/sounds/file.mp3', 'loader-id', 'slug')
    // Extract the /media/... path from first argument
    let media_idx = onclick.find("'/media/")?;
    let rest = &onclick[media_idx + 1..]; // skip the opening single-quote
    let end = rest.find('\'')?;
    Some(rest[..end].to_string())
}

fn md5_short(s: &str) -> String {
    format!("{:x}", md5::compute(s))[..8].to_string()
}

use base64::{engine::general_purpose, Engine as _};
use tauri::Manager;

#[tauri::command]
async fn fetch_audio_bytes(url: String) -> Result<String, String> {
    let bytes = if url.starts_with("http") {
        let client = make_client()?;
        client
            .get(&url)
            .send()
            .await
            .map_err(|e| e.to_string())?
            .bytes()
            .await
            .map_err(|e| e.to_string())?
            .to_vec()
    } else {
        // Handle local file paths, potentially stripping file:// prefix
        let path = url
            .trim_start_matches("file://")
            .trim_start_matches("/")
            .replace("/", "\\"); // Ensure Windows path format if needed, but fs::read is usually smart

        std::fs::read(&path).map_err(|e| format!("Failed to read local file {}: {}", path, e))?
    };

    Ok(general_purpose::STANDARD.encode(&bytes))
}

#[tauri::command]
async fn save_upload_sound(
    app: tauri::AppHandle,
    id: String,
    file_name: String,
    bytes: Vec<u8>,
) -> Result<String, String> {
    let app_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let uploads_dir = app_dir.join("uploads");

    if !uploads_dir.exists() {
        std::fs::create_dir_all(&uploads_dir).map_err(|e| e.to_string())?;
    }

    // Save with the ID as filename to avoid collisions, keep original extension
    let extension = std::path::Path::new(&file_name)
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("mp3");

    let file_path = uploads_dir.join(format!("{}.{}", id, extension));
    std::fs::write(&file_path, bytes).map_err(|e| e.to_string())?;

    Ok(file_path.to_string_lossy().to_string())
}

#[tauri::command]
async fn delete_upload_sound(path: String) -> Result<(), String> {
    let path = std::path::Path::new(&path);
    if path.exists() {
        std::fs::remove_file(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
async fn open_cache_folder(app: tauri::AppHandle) -> Result<(), String> {
    let app_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let cache_dir = app_dir.join("cache");

    if !cache_dir.exists() {
        std::fs::create_dir_all(&cache_dir).map_err(|e| e.to_string())?;
    }

    // Use tauri-plugin-opener or custom shell command to open folder
    #[cfg(target_os = "windows")]
    {
        use std::process::Command;
        Command::new("explorer")
            .arg(cache_dir.to_string_lossy().to_string())
            .spawn()
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            search_sounds,
            get_trending,
            fetch_audio_bytes,
            save_upload_sound,
            delete_upload_sound,
            open_cache_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
