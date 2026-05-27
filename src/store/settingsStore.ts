import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { AppSettings } from '../types/settings'

interface SettingsStore extends AppSettings {
  updateSettings: (settings: Partial<AppSettings>) => void
  bindHotkey: (soundId: string, keyCombo: string) => void
  unbindHotkey: (soundId: string) => void
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      defaultMicDeviceId: 'default',
      defaultOutputDeviceId: 'default',
      masterVolume: 0.8,
      micVolume: 1.0,
      soundboardVolume: 0.8,
      hotkeys: {},
      cacheDir: '',
      maxCacheSizeMB: 500,
      autoDownload: true,
      animationsEnabled: true,
      compactMode: false,
      routeToMic: false,
      startMinimized: false,
      updateSettings: (partial) => set((state) => ({ ...state, ...partial })),
      bindHotkey: (soundId, keyCombo) => set((state) => ({
        hotkeys: { ...state.hotkeys, [soundId]: keyCombo }
      })),
      unbindHotkey: (soundId) => set((state) => {
        const next = { ...state.hotkeys }
        delete next[soundId]
        return { hotkeys: next }
      }),
    }),
    { name: 'sounddock-settings' }
  )
)
