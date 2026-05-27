import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Sound } from '../types/sound'

interface FavoritesStore {
  favorites: Sound[]
  toggle: (sound: Sound) => void
  isFavorited: (id: string) => boolean
}

export const useFavoritesStore = create<FavoritesStore>()(
  persist(
    (set, get) => ({
      favorites: [],
      toggle: (sound) => set((s) => ({
        favorites: s.favorites.find(f => f.id === sound.id)
          ? s.favorites.filter(f => f.id !== sound.id)
          : [{ ...sound, isFavorited: true }, ...s.favorites]
      })),
      isFavorited: (id) => get().favorites.some(f => f.id === id),
    }),
    { name: 'sounddock-favorites' }
  )
)
