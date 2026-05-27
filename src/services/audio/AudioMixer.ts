import { invoke } from '@tauri-apps/api/core'

/**
 * AudioMixer — Voicemod-style mic + soundboard mixing
 *
 * Architecture:
 *   Real Mic ──► Web Audio API ──► AudioContext.setSinkId(CABLE Input) [primary]
 *                                ──► off-screen <audio> element [fallback]
 *   Sound URLs ──► off-screen <audio>.setSinkId(CABLE Input)
 *
 * IMPORTANT: Never use display:none on audio elements — Chromium/WebView2 throttles
 * hidden media elements to zero, causing Discord Error 3002 (silent input).
 * Off-screen positioning (left: -9999px) keeps the pipeline fully active.
 */

export class AudioMixer {
  private ctx: AudioContext | null = null
  private micStream: MediaStream | null = null
  private micGainNode: GainNode | null = null
  private mixDest: MediaStreamAudioDestinationNode | null = null
  private outputElement: HTMLAudioElement | null = null
  private analyser: AnalyserNode | null = null

  private soundElements: Map<string, HTMLAudioElement | { _source: AudioBufferSourceNode; _gain: GainNode }> = new Map()

  private _active = false
  private _cableDeviceId = ''
  private _micVolume = 1.0
  private _generation = 0
  private _usedNativeSinkId = false

  // ── Lifecycle ────────────────────────────────────────────────────────────────

  async start(micDeviceId: string, cableInputDeviceId: string): Promise<void> {
    await this.stop()
    const generation = ++this._generation

    this._cableDeviceId = cableInputDeviceId

    try {
      // 1. Create AudioContext at 48kHz to match VB-CABLE's native rate
      const ctx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' })
      this.ctx = ctx

      if (ctx.state === 'suspended') {
        await ctx.resume().catch(console.warn)
      }

      // 2. Capture microphone with relaxed constraints (lets DAC negotiate native rate)
      const constraints: MediaStreamConstraints = {
        audio: {
          deviceId: micDeviceId && micDeviceId !== 'default'
            ? { ideal: micDeviceId }
            : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      }

      const micStream = await navigator.mediaDevices.getUserMedia(constraints)

      if (this.ctx !== ctx || generation !== this._generation) {
        micStream.getTracks().forEach((t) => t.stop())
        await ctx.close().catch(() => {})
        return
      }

      this.micStream = micStream

      // 3. Build audio graph: mic → gain → analyser → mixDest
      const micSource = ctx.createMediaStreamSource(this.micStream)
      this.micGainNode = ctx.createGain()
      this.micGainNode.gain.value = this._micVolume

      this.analyser = ctx.createAnalyser()
      this.analyser.fftSize = 2048
      this.analyser.smoothingTimeConstant = 0.0

      // CENTRAL MIX BUS: All audio (mic + soundboard) goes here
      this.mixDest = ctx.createMediaStreamDestination()

      micSource.connect(this.micGainNode)
      this.micGainNode.connect(this.analyser)
      this.analyser.connect(this.mixDest)

      // 4. Create an off-screen <audio> element to "sink" the mixed stream to VB-CABLE
      // This is the most reliable way to route to a virtual device in WebView2/Chromium
      const outputEl = document.createElement('audio')
      outputEl.id = 'sounddock-mic-mixer-output'
      outputEl.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;'
      document.body.appendChild(outputEl)

      outputEl.srcObject = this.mixDest.stream
      outputEl.muted = false

      if (this.ctx !== ctx || generation !== this._generation) {
        outputEl.remove()
        micStream.getTracks().forEach((t) => t.stop())
        await ctx.close().catch(() => {})
        return
      }

      await outputEl.play()

      if ('setSinkId' in outputEl) {
        try {
          await (outputEl as any).setSinkId(cableInputDeviceId)
          console.log('[AudioMixer] Routed mix bus to VB-CABLE:', cableInputDeviceId)
        } catch (e) {
          console.warn('[AudioMixer] setSinkId failed on output element:', e)
        }
      }

      this.outputElement = outputEl
      this._active = true
      console.log('[AudioMixer] Started with unified Mix Bus architecture')
    } catch (err) {
      console.error('[AudioMixer] Failed to start:', err)
      await this.stop()
      throw err
    }
  }

  async stop(): Promise<void> {
    this._active = false
    this._generation++

    this.stopAllSounds()

    if (this.outputElement) {
      this.outputElement.pause()
      this.outputElement.srcObject = null
      this.outputElement.remove()
      this.outputElement = null
    }

    const existing = document.getElementById('sounddock-mic-mixer-output')
    if (existing) existing.remove()

    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop())
      this.micStream = null
    }

    if (this.ctx && this.ctx.state !== 'closed') {
      await this.ctx.close().catch(() => {})
    }
    this.ctx = null
    this.micGainNode = null
    this.mixDest = null
    this.analyser = null

    console.log('[AudioMixer] Stopped')
  }

  getMicLevel(): number {
    if (!this._active || !this.analyser) return 0
    const dataArray = new Uint8Array(this.analyser.fftSize)
    this.analyser.getByteTimeDomainData(dataArray)
    let peak = 0
    for (let i = 0; i < dataArray.length; i++) {
      const amplitude = Math.abs(dataArray[i] - 128) / 128
      if (amplitude > peak) peak = amplitude
    }
    return peak
  }

  // ── Sound routing ─────────────────────────────────────────────────────────────

  async playSound(id: string, url: string, volume: number): Promise<void> {
    if (!this._active || !this._cableDeviceId || !this.ctx) {
      console.warn('[AudioMixer] playSound ignored: mixer not active or context missing')
      return
    }

    // Ensure context is running (can be suspended by browser policy)
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(console.warn)
    }

    console.log('[AudioMixer] playSound request:', id, url, 'Ctx state:', this.ctx.state)
    this.stopSound(id)

    try {
      // Use Tauri backend to fetch audio bytes to bypass CORS restrictions
      const base64: string = await invoke('fetch_audio_bytes', { url })
      if (!this._active || !this.ctx) return
      console.log('[AudioMixer] Fetch success, bytes length:', base64.length)

      // Decode base64 to ArrayBuffer
      const binaryStr = atob(base64)
      const bytes = new Uint8Array(binaryStr.length)
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i)
      }

      console.log('[AudioMixer] Decoding audio data...')
      const audioBuffer = await this.ctx.decodeAudioData(bytes.buffer)
      
      // Post-async guard: verify we are still active and context exists
      if (!this._active || !this.ctx) return
      console.log('[AudioMixer] Decode success. Duration:', audioBuffer.duration)

      const source = this.ctx.createBufferSource()
      const gainNode = this.ctx.createGain()
      gainNode.gain.value = Math.min(1, Math.max(0, volume))

      source.buffer = audioBuffer
      source.connect(gainNode)

      // Connect to the Analyser node (which is already connected to mixDest)
      // This ensures sounds share the exact same final path as the mic
      // and show up on the level meter/visualizer.
      if (this.analyser) {
        gainNode.connect(this.analyser)
        console.log('[AudioMixer] Sound connected to Analyser (Mix Path)')
      } else if (this.mixDest) {
        // Fallback directly to mixDest if analyser is missing for some reason
        gainNode.connect(this.mixDest)
        console.log('[AudioMixer] Sound connected to mixDest (fallback)')
      } else {
        console.error('[AudioMixer] CRITICAL: No output destination available!')
        return
      }

      source.onended = () => {
        const el = this.soundElements.get(id)
        if (el && '_source' in el && el._source === source) {
          this.soundElements.delete(id)
          console.log('[AudioMixer] Sound ended:', id)
        }
      }

      this.soundElements.set(id, { _source: source, _gain: gainNode })
      source.start(0)
      console.log('[AudioMixer] Playback started:', id)
    } catch (e) {
      console.error('[AudioMixer] playSound failed:', e)
      this.stopSound(id)
    }
  }

  stopSound(id: string): void {
    const el = this.soundElements.get(id)
    if (!el) return

    if ('_source' in el) {
      // Web Audio graph path
      try { el._source.stop() } catch {}
      el._source.disconnect()
      el._gain.disconnect()
    } else {
      // HTMLAudioElement path (legacy/fallback)
      el.pause()
      el.src = ''
      el.remove()
    }
    this.soundElements.delete(id)
  }

  stopAllSounds(): void {
    this.soundElements.forEach((el) => {
      if ('_source' in el) {
        try { el._source.stop() } catch {}
        el._source.disconnect()
        el._gain.disconnect()
      } else {
        el.pause()
        el.src = ''
        el.remove()
      }
    })
    this.soundElements.clear()
  }

  setMicVolume(v: number): void {
    this._micVolume = v
    if (this.micGainNode && this.ctx) {
      this.micGainNode.gain.setTargetAtTime(v, this.ctx.currentTime, 0.01)
    }
  }

  setSoundVolume(id: string, v: number): void {
    const el = this.soundElements.get(id)
    if (!el) return
    if ('_source' in el) {
      if (this.ctx) {
        el._gain.gain.setTargetAtTime(Math.min(1, Math.max(0, v)), this.ctx.currentTime, 0.01)
      } else {
        el._gain.gain.value = Math.min(1, Math.max(0, v))
      }
    } else {
      el.volume = Math.min(1, Math.max(0, v))
    }
  }

  get active(): boolean {
    return this._active
  }

  get cableDeviceId(): string {
    return this._cableDeviceId
  }
}

export const audioMixer = new AudioMixer()
