import { create } from 'zustand'
import { Sound } from '../types/sound'
import { persist } from 'zustand/middleware'

interface SoundsStore {
  allSounds: Map<string, Sound>
  registerSounds: (sounds: Sound[]) => void
  getSound: (id: string) => Sound | undefined
}

// A central registry for all sound metadata (URLs, paths, titles)
// This is critical for hotkeys to find the actual file to play.
export const useSoundsStore = create<SoundsStore>()(
  persist(
    (set, get) => ({
      allSounds: new Map(),
      registerSounds: (sounds) => set((state) => {
        const next = new Map(state.allSounds)
        sounds.forEach(s => next.set(s.id, s))
        return { allSounds: next }
      }),
      getSound: (id) => get().allSounds.get(id),
    }),
    {
      name: 'sounddock-registry',
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name)
          if (!str) return null
          const data = JSON.parse(str)
          // Map is not JSON serializable, convert array back to Map
          if (data.state && data.state.allSounds) {
            data.state.allSounds = new Map(data.state.allSounds)
          }
          return data
        },
        setItem: (name, value) => {
          const data = { ...value }
          // Convert Map to array for JSON storage
          if (data.state && data.state.allSounds) {
            ;(data.state as any).allSounds = Array.from((data.state.allSounds as Map<string, Sound>).entries())
          }
          localStorage.setItem(name, JSON.stringify(data))
        },
        removeItem: (name) => localStorage.removeItem(name),
      }
    }
  )
)
