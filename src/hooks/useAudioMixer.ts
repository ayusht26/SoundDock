import { useEffect, useRef } from 'react'
import { useSettingsStore } from '../store/settingsStore'
import { audioMixer } from '../services/audio/AudioMixer'
import { audioEngine } from '../services/audio/AudioEngine'
import { toast } from 'sonner'

export function useAudioMixer() {
  const { routeToMic, defaultMicDeviceId, defaultOutputDeviceId, micVolume } = useSettingsStore()

  const isRunningRef = useRef(false)

  // ── 1. Route Howler output to selected speakers ───────────────────────────
  useEffect(() => {
    if (defaultOutputDeviceId && defaultOutputDeviceId !== 'default') {
      audioEngine.setOutputDevice(defaultOutputDeviceId)
    }
  }, [defaultOutputDeviceId])

  // ── 2. Mixer lifecycle ────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false

    if (!routeToMic) {
      if (isRunningRef.current) {
        audioMixer.stop()
        isRunningRef.current = false
        toast.info('Mic routing disabled', { description: 'Sounds play to your speakers only' })
      }
      return
    }

    const startMixer = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices()
        if (cancelled) return

        const cableInput = devices.find(
          (d) =>
            d.kind === 'audiooutput' &&
            /cable\s*input|vb-audio|vb-cable/i.test(d.label)
        )

        if (!cableInput) {
          toast.error('VB-CABLE Not Detected', {
            description: 'Install VB-CABLE from vb-audio.com and restart your PC.',
            duration: 8000,
          })
          return
        }

        if (cancelled) return

        await audioMixer.start(defaultMicDeviceId, cableInput.deviceId)

        if (cancelled) {
          audioMixer.stop()
          isRunningRef.current = false
          return
        }

        isRunningRef.current = true
        toast.success('🎙️ Mic routing active', {
          description: 'Your mic + sounds are now going to Discord via VB-CABLE!',
        })
      } catch (err: any) {
        if (cancelled) return
        isRunningRef.current = false
        console.error('[useAudioMixer] Failed to start:', err)
        const msg = err?.message ?? ''
        if (/permission|denied/i.test(msg)) {
          toast.error('Microphone access denied', {
            description: 'Allow mic access in Windows Settings → Privacy → Microphone',
          })
        } else {
          toast.error('Mic routing failed', { description: msg || 'Could not access audio hardware' })
        }
      }
    }

    startMixer()

    return () => {
      cancelled = true
    }
  }, [routeToMic, defaultMicDeviceId])

  // ── 3. Only stop on true unmount (empty deps) ─────────────────────────────
  useEffect(() => {
    return () => {
      audioMixer.stop()
      isRunningRef.current = false
    }
  }, [])

  // ── 4. Sync mic volume ────────────────────────────────────────────────────
  useEffect(() => {
    audioMixer.setMicVolume(micVolume)
  }, [micVolume])
}
