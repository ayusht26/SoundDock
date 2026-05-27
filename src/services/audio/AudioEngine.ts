import { Howl, Howler } from 'howler'
import { Sound } from '../../types/sound'
import { audioMixer } from './AudioMixer'
import { convertFileSrc } from '@tauri-apps/api/core'

class AudioEngine {
  private sounds: Map<string, Howl> = new Map()
  private _outputDeviceId = 'default'

  play(sound: Sound, volume = 0.8, onStop?: () => void): void {
    const rawUrl = sound.cachedPath ?? sound.mp3Url
    
    // For local files (cached or uploaded), we must use convertFileSrc to bypass browser security
    // For remote Myinstants URLs, we use html5: true to bypass CORS
    const isRemote = rawUrl.startsWith('http')
    const howlerUrl = !isRemote ? convertFileSrc(rawUrl) : rawUrl

    console.log('[AudioEngine] Play request:', {
      id: sound.id,
      title: sound.title,
      isRemote,
      rawUrl,
      howlerUrl,
      volume,
      ctxState: (Howler as any).ctx?.state
    })

    // Stop any existing instance of this sound
    if (this.sounds.has(sound.id)) {
      console.log('[AudioEngine] Stopping existing instance of:', sound.id)
      this.sounds.get(sound.id)?.stop()
    }

    // ── Path 1: Howler → user's speakers (they can hear it) ──────────────────
    const howl = new Howl({
      src: [howlerUrl],
      volume,
      html5: isRemote, // Use HTML5 mode for remote URLs (CORS bypass), Web Audio for local
      onload: () => {
        console.log(`[AudioEngine] Howl LOADED (${isRemote ? 'HTML5' : 'WebAudio'}):`, sound.id)
        
        // Apply output device
        if (this._outputDeviceId && this._outputDeviceId !== 'default') {
          if (isRemote) {
            // Path A: HTML5 Mode (Myinstants)
            // We need to find the actual <audio> element Howler is using
            const node = (howl as any)._sounds?.[0]?._node as HTMLAudioElement | undefined
            if (node && 'setSinkId' in node) {
              (node as any).setSinkId(this._outputDeviceId)
                .then(() => console.log('[AudioEngine] HTML5 output routed to:', this._outputDeviceId))
                .catch((e: any) => console.warn('[AudioEngine] HTML5 setSinkId failed:', e))
            }
          } else {
            // Path B: Web Audio Mode (Uploads/Local)
            if ((Howler as any).ctx && 'setSinkId' in (Howler as any).ctx) {
              (Howler as any).ctx.setSinkId(this._outputDeviceId)
                .then(() => console.log('[AudioEngine] WebAudio output routed to:', this._outputDeviceId))
                .catch((e: any) => console.warn('[AudioEngine] WebAudio setSinkId failed:', e))
            }
          }
        }
      },
      onloaderror: (_id, err) => {
        console.error('[AudioEngine] Howl LOAD ERROR:', sound.id, err)
      },
      onplayerror: (_id, err) => {
        console.error('[AudioEngine] Howl PLAY ERROR:', sound.id, err)
        // Auto-resume context if it was blocked
        if (err === 'decoding' || (Howler as any).ctx?.state === 'suspended') {
          (Howler as any).ctx?.resume().then(() => howl.play())
        }
      },
      onend: () => {
        console.log('[AudioEngine] Howl ended:', sound.id)
        this.sounds.delete(sound.id)
        audioMixer.stopSound(sound.id) // Sync stop on mixer path
        onStop?.()
      },
      onstop: () => {
        console.log('[AudioEngine] Howl stopped:', sound.id)
        this.sounds.delete(sound.id)
        audioMixer.stopSound(sound.id)
        onStop?.()
      },
    })

    howl.play()
    this.sounds.set(sound.id, howl)

    // ── Path 2: Mixer → VB-CABLE Input → Discord (if Route to Mic is ON) ────
    if (audioMixer.active) {
      console.log('[AudioEngine] Routing to mixer:', sound.id)
      // AudioMixer uses Tauri backend to fetch, so it needs the RAW path (no convertFileSrc)
      audioMixer.playSound(sound.id, rawUrl, volume).catch(console.warn)
    }
  }

  stop(soundId: string): void {
    this.sounds.get(soundId)?.stop()
    this.sounds.delete(soundId)
    audioMixer.stopSound(soundId)
  }

  stopAll(): void {
    this.sounds.forEach((h) => h.stop())
    this.sounds.clear()
    audioMixer.stopAllSounds()
  }

  setMasterVolume(volume: number): void {
    Howler.volume(volume)
  }

  setOutputDevice(deviceId: string): void {
    if (!deviceId || deviceId === 'default') return

    this._outputDeviceId = deviceId

    // Update all currently loaded sounds
    this.sounds.forEach((howl) => {
      const sound = (howl as any)._sounds?.[0]
      const node: HTMLAudioElement | undefined = sound?._node
      if (node && 'setSinkId' in node) {
        (node as any).setSinkId(deviceId).catch((e: any) =>
          console.warn('[AudioEngine] setSinkId failed:', e)
        )
      }
    })
  }

  isPlaying(soundId: string): boolean {
    return this.sounds.has(soundId) && (this.sounds.get(soundId)?.playing() ?? false)
  }
}

export const audioEngine = new AudioEngine()
