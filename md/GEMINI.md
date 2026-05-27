# GEMINI.md — SoundDock Project Intelligence File

> This file is the source of truth for the SoundDock project. It documents the architecture, implemented features, and the roadmap for distribution.

---

## 🧠 What Is SoundDock?

SoundDock is a **production-grade desktop soundboard application** for Windows. It allows users to:
- **Search & Play**: Instant access to thousands of sounds from Myinstants.
- **Custom Uploads**: Persistent local storage for personal sound collections.
- **Global Hotkeys**: Trigger sounds with keyboard shortcuts even when the app is minimized.
- **Pro Audio Routing**: Mix mic + soundboard into a single virtual stream for Discord/Streaming.
- **Premium UI**: Modern dark theme with smooth Framer Motion animations and glassmorphism.

---

## 🚀 Key Features Implemented

### 1. Hybrid Audio Engine
- **Myinstants Path**: Uses HTML5 mode to bypass CORS restrictions for remote URLs.
- **Local/Upload Path**: Uses Web Audio API + Tauri's `convertFileSrc` to play local disk files securely.
- **Unified Routing**: Both paths converge into a central "Mix Bus" routed to VB-CABLE via an off-screen `<audio>` element.

### 2. Persistent Custom Library
- **Disk Storage**: Uploaded files are physically copied to `%APPDATA%/SoundDock/uploads`.
- **Session Persistence**: Sound metadata is saved in a persistent Zustand store, surviving app restarts.

### 3. Global Hotkey System
- **Interactive GUI**: Users can record complex key combinations (e.g., `Ctrl+Alt+P`).
- **Sound Registry**: A central `soundsStore` maps IDs to real URLs/paths, ensuring hotkeys always find the correct file.
- **System-Wide**: Works globally across all Windows applications.

### 4. Advanced Settings & Help
- **Device Management**: Real-time microphone and speaker enumeration with live level meters.
- **Help Center**: Step-by-step pro setup guide for VB-CABLE and Discord configuration.
- **Direct Access**: Button to open the local cache folder in Windows Explorer.

---

## 📁 File System Architecture

### 🦀 Rust Backend (`src-tauri/src/`)
| File | Responsibility |
|---|---|
| `lib.rs` | The core "brain". Handles scraping (Myinstants), audio proxying (CORS bypass), persistent file saving for uploads, and folder opening. |
| `main.rs` | Standard entry point that boots the library. |
| `capabilities/desktop.json` | Security configuration. Grants granular permissions for global shortcuts and file access. |

### ⚛️ React Frontend (`src/`)
| Folder/File | Responsibility |
|---|---|
| **Services** | |
| `audio/AudioMixer.ts` | **The Heart.** Manages the Web Audio graph, mix bus, and routing to VB-CABLE. |
| `audio/AudioEngine.ts` | **The Player.** Controls Howler.js, handles the Hybrid (HTML5 vs WebAudio) loading logic. |
| `scraper/MyinstantsScraper.ts` | Communicates with Rust to fetch and register sound metadata. |
| **Hooks** | |
| `useAudioMixer.ts` | Manages the lifecycle of the mixer, ensuring it starts/stops correctly with React StrictMode. |
| `useHotkeys.ts` | Listens for global shortcut events and triggers the AudioEngine. |
| **Stores (Zustand)** | |
| `settingsStore.ts` | Persists user preferences (volumes, devices, hotkey bindings). |
| `soundsStore.ts` | **The Registry.** Remembers every sound the app has seen so hotkeys work reliably. |
| `audioStore.ts` | Tracks currently playing sounds for the UI waveform effects. |
| **Pages** | |
| `TrendingPage.tsx` | Main dashboard for popular sounds. |
| `UploadsPage.tsx` | Custom sound management with drag-and-drop and disk persistence. |
| `SettingsPage.tsx` | **Premium GUI.** Device config, hotkey recording, and the Help Center. |
| **Components** | |
| `AppShell.tsx` | The master layout and page router. |
| `PlayerPanel.tsx` | The right sidebar with "Now Playing", "Recently Played", and volume sliders. |

---

## 🎨 Design System
- **Theme**: Obsidian Dark (`#0f1117`) with Discord Blurple accents.
- **Visuals**: Glassmorphic panels, gradient borders, and shadow glows on active elements.
- **Motion**: `Framer Motion` used for staggered page reveals and interactive component transitions.
- **Window**: Centered on startup with a default size of `1100x750`.

---

## 📦 Compilation & Distribution Plan

We are moving into the **Compilation Phase**. The goal is a one-click setup for the end-user.

### 1. Requirements
- **Build Tool**: `Wix Toolset` (required for creating `.msi` installers).
- **Command**: `npm run tauri build`.

### 2. Bundling Strategy
- All React code will be minified and bundled into the native executable.
- The installer will automatically create the necessary `%APPDATA%` folders on first run.

### 3. User Onboarding
- The **only** manual step for the user is installing the **VB-CABLE drivers**.
- Our new **Help Tab** serves as the user manual, walking them through the driver install and the 2-step Discord configuration.

---

*Last updated: Final Feature Implementation Phase. Current version 0.1.0 ready for bundling.*
