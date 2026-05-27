import { useEffect } from 'react'
import { register, unregisterAll } from '@tauri-apps/plugin-global-shortcut'
import { useSettingsStore } from '../store/settingsStore'
import { audioEngine } from '../services/audio/AudioEngine'
import { useAudioStore } from '../store/audioStore'
import { useSoundsStore } from '../store/soundsStore'

export function useHotkeys() {
  const { hotkeys, masterVolume } = useSettingsStore()
  const { addPlaying, removePlaying } = useAudioStore()
  const { getSound } = useSoundsStore()

  useEffect(() => {
    let active = true

    const setupHotkeys = async () => {
      try {
        console.log('[useHotkeys] UNREGISTERING ALL...')
        await unregisterAll()
        if (!active) return

        const activeHotkeys = Object.entries(hotkeys).filter(([_, combo]) => !!combo)
        console.log('[useHotkeys] Registering shortcuts count:', activeHotkeys.length)

        for (const [soundId, keyCombo] of activeHotkeys) {
          try {
            console.log(`[useHotkeys] ATTEMPTING: ${keyCombo} -> ${soundId}`)
            await register(keyCombo, (event) => {
              console.log('[useHotkeys] GLOBAL EVENT RECEIVED:', event)
              
              if (event.state === 'Pressed') {
                console.log('[useHotkeys] MATCH - PRESS DETECTED:', keyCombo, 'for sound:', soundId)
                
                // CRITICAL: Look up the real sound data from the store
                const sound = getSound(soundId)
                console.log('[useHotkeys] Registry lookup result:', sound ? 'FOUND' : 'MISSING', soundId)
                
                if (sound) {
                  console.log('[useHotkeys] CALLING ENGINE PLAY for:', sound.title)
                  audioEngine.play(sound, masterVolume, () => {
                    console.log('[useHotkeys] Callback: removing from playing store', soundId)
                    removePlaying(soundId)
                  })
                  addPlaying({ 
                    soundId, 
                    startedAt: Date.now(), 
                    volume: masterVolume, 
                    howlId: 0 
                  })
                } else {
                  console.error('[useHotkeys] ERROR: Sound data is missing for ID:', soundId)
                  console.log('[useHotkeys] Current Registry keys:', Array.from(useSoundsStore.getState().allSounds.keys()))
                }
              }
            })
            console.log(`[useHotkeys] SUCCESS: Bound ${keyCombo} to ${soundId}`)
          } catch (err) {
            console.error(`[useHotkeys] FAILED to register ${keyCombo}:`, err)
          }
        }
      } catch (err) {
        console.error('[useHotkeys] CRITICAL SETUP ERROR:', err)
      }
    }

    setupHotkeys()

    return () => {
      console.log('[useHotkeys] Cleanup - unregistering')
      active = false
      unregisterAll().catch(() => {})
    }
  }, [hotkeys, masterVolume, getSound, addPlaying, removePlaying])
}
