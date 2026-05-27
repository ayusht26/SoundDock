<div align="center">

<br/>

```
███████╗ ██████╗ ██╗   ██╗███╗   ██╗██████╗ ██████╗  ██████╗  ██████╗██╗  ██╗
██╔════╝██╔═══██╗██║   ██║████╗  ██║██╔══██╗██╔══██╗██╔═══██╗██╔════╝██║ ██╔╝
███████╗██║   ██║██║   ██║██╔██╗ ██║██║  ██║██║  ██║██║   ██║██║     █████╔╝ 
╚════██║██║   ██║██║   ██║██║╚██╗██║██║  ██║██║  ██║██║   ██║██║     ██╔═██╗ 
███████║╚██████╔╝╚██████╔╝██║ ╚████║██████╔╝██████╔╝╚██████╔╝╚██████╗██║  ██╗
╚══════╝ ╚═════╝  ╚═════╝ ╚═╝  ╚═══╝╚═════╝ ╚═════╝  ╚═════╝  ╚═════╝╚═╝  ╚═╝
```

**The soundboard that doesn't get in your way.**

[![Version](https://img.shields.io/badge/version-1.0.0-5865F2?style=for-the-badge&logoColor=white)](https://github.com/ayush/sounddock/releases)
[![Platform](https://img.shields.io/badge/Windows-10%2F11-0078D4?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/ayush/sounddock/releases)
[![Built with Tauri](https://img.shields.io/badge/Built%20with-Tauri-FFC131?style=for-the-badge&logo=tauri&logoColor=black)](https://tauri.app)
[![License](https://img.shields.io/badge/license-MIT-22c55e?style=for-the-badge)](LICENSE)

<br/>

</div>

---

<br/>

## ✦ What is SoundDock?

SoundDock is a **production-grade, native Windows soundboard** built for streamers, gamers, and content creators. Search thousands of sounds, upload your own, trigger them with global hotkeys, and route everything directly into Discord — all from a single, fast, beautiful app.

No Electron. No bloat. Built with **Tauri + Rust + React** — it launches in under a second and uses a fraction of the RAM that other apps consume.

<br/>

---

<br/>

## ✦ Features

<br/>

| | Feature | Description |
|---|---|---|
| 🔍 | **Instant Sound Search** | Search and play thousands of sounds from Myinstants in real-time |
| 📁 | **Custom Sound Library** | Upload your own `.mp3` / `.wav` files — stored permanently on disk |
| ⌨️ | **Global Hotkeys** | Bind any sound to `Ctrl+Alt+Key` — fires even when the app is minimized |
| 🎚️ | **Pro Audio Routing** | Mix your mic + soundboard into one virtual stream via VB-CABLE |
| 🎛️ | **Live Level Meters** | Real-time microphone and speaker visualization |
| 💾 | **Session Persistence** | Your library, bindings, and settings survive every restart |
| 🌙 | **Premium Dark UI** | Obsidian dark theme with glassmorphism, gradients, and smooth animations |

<br/>

---

<br/>

## ✦ Installation

<br/>

### Step 1 — Install VB-CABLE *(required for audio routing)*

> VB-CABLE is a **free** virtual audio driver. It creates a virtual microphone on your PC that SoundDock routes its audio into — so Discord hears both your voice and your sounds.

1. Go to → **[vb-audio.com/Cable](https://vb-audio.com/Cable/)**
2. Download **VBCABLE_Driver_Pack43.zip**
3. Extract it → Right-click `VBCABLE_Setup_x64.exe` → **"Run as Administrator"**
4. Click **Install Driver** → Restart your PC

<br/>

### Step 2 — Install SoundDock

1. Go to the **[Releases page](https://github.com/ayush/sounddock/releases/latest)**
2. Download **`sounddock_1.0.0_x64-setup.exe`**
3. Double-click it → Windows setup wizard opens
4. Click **Next → Install → Finish**
5. Launch **SoundDock** from your Start Menu

<br/>

> **⚠️ Windows SmartScreen Warning**
> You may see *"Windows protected your PC"* on first launch. This is normal for unsigned indie apps.
> Click **"More info"** → **"Run anyway"** to proceed.

<br/>

---

<br/>

## ✦ Setup Guide

<br/>

### Configure Discord for Pro Audio Routing

Once SoundDock and VB-CABLE are both installed, do this **one-time setup** in Discord:

**1. Set your Input Device**

```
Discord → Settings (⚙️) → Voice & Video
→ Input Device → select "CABLE Output (VB-Audio Virtual Cable)"
```

**2. Set SoundDock's output**

```
SoundDock → Settings Tab → Audio Devices
→ Soundboard Output → select "CABLE Input (VB-Audio Virtual Cable)"
```

That's it. Discord will now hear your voice **and** your soundboard through one clean stream.

<br/>

---

<br/>

## ✦ How to Use

<br/>

### 🔍 Trending Tab — Browse & Play Sounds
- Open the app — trending sounds load automatically
- Use the **search bar** at the top to find any sound by name
- Click any **sound card** to play it instantly
- Right-click a card to **assign a hotkey** or add it to favourites

<br/>

### 📁 Uploads Tab — Your Custom Library
- Click **"Upload Sound"** or drag-and-drop any `.mp3` / `.wav` file
- Your files are saved permanently to `%APPDATA%\SoundDock\uploads`
- They survive restarts, updates, and reinstalls
- Right-click any uploaded sound to rename, delete, or bind a hotkey

<br/>

### ⌨️ Hotkeys — Trigger Sounds Globally
- Right-click any sound → **"Assign Hotkey"**
- Press your desired key combination (e.g. `Ctrl + Alt + 1`)
- The binding is saved automatically
- Works **system-wide** — even when SoundDock is minimized to tray

<br/>

### 🎚️ Settings Tab — Audio & Devices
- **Microphone Input** — select your real mic
- **Soundboard Output** — select `CABLE Input` for Discord routing
- **Master Volume** — controls overall soundboard loudness
- **Mic Volume** — controls how loud your mic is in the mix
- **Open Cache Folder** — quick access to your uploads directory

<br/>

### 📖 Help Tab — Built-in Manual
- Full step-by-step VB-CABLE install guide
- Discord voice settings walkthrough with screenshots
- Troubleshooting for common audio issues

<br/>

---

<br/>

## ✦ Tech Stack

<br/>

| Layer | Technology |
|---|---|
| **Runtime** | [Tauri 2](https://tauri.app) — native Windows app, no Chromium |
| **Backend** | Rust — audio proxy, file system, hotkey engine |
| **Frontend** | React 18 + TypeScript |
| **UI Library** | shadcn/ui + custom glassmorphic components |
| **Animations** | Framer Motion |
| **State** | Zustand with persistence |
| **Audio** | Howler.js + Web Audio API |
| **Build** | Vite + WiX Toolset |

<br/>

---

<br/>

## ✦ Requirements

| Requirement | Details |
|---|---|
| **OS** | Windows 10 or Windows 11 (64-bit only) |
| **RAM** | ~50 MB (it's Rust, not Electron) |
| **Audio Driver** | VB-CABLE Virtual Audio Driver *(free)* |
| **Runtime** | None — everything is bundled in the installer |

<br/>

---

<br/>

## ✦ Troubleshooting

<br/>

**Sounds play but Discord can't hear them**
> Make sure your Discord Input Device is set to `CABLE Output` and SoundDock's Soundboard Output is set to `CABLE Input`. Both must match.

**VB-CABLE not showing up in device list**
> Restart your PC after installing the driver. Windows needs a reboot to register new audio devices.

**App says "hotkey already in use"**
> Another app is using that key combination. Try a different combo like `Ctrl + Alt + F1`.

**Uploaded sound disappeared after reinstall**
> Your files are stored in `%APPDATA%\SoundDock\uploads`. Open File Explorer, paste that path in the address bar, and your files are still there.

<br/>

---

<br/>

## ✦ Roadmap

- [ ] Soundboard categories & folders
- [ ] OBS integration via WebSocket
- [ ] Per-sound volume control
- [ ] Sound import from YouTube
- [ ] Auto-updater

<br/>

---

<br/>

<div align="center">

Made with 🎵 and Rust by **Ayush**

*If SoundDock saved your stream, leave a ⭐ — it means a lot.*

</div>