import { create } from 'zustand'
import { PlaybackState } from '../types/audio'
import { Sound } from '../types/sound'

interface AudioStore {
  playing: Map<string, PlaybackState>
  masterVolume: number
  outputDeviceId: string
  recentlyPlayed: Sound[]
  addPlaying: (state: PlaybackState) => void
  removePlaying: (soundId: string) => void
  setMasterVolume: (v: number) => void
  setOutputDevice: (id: string) => void
  addToRecent: (sound: Sound) => void
  stopAll: () => void
}

export const useAudioStore = create<AudioStore>((set) => ({
  playing: new Map(),
  masterVolume: 0.8,
  outputDeviceId: 'default',
  recentlyPlayed: [],
  addPlaying: (state) => set((s) => {
    const next = new Map(s.playing)
    next.set(state.soundId, state)
    return { playing: next }
  }),
  removePlaying: (soundId) => set((s) => {
    const next = new Map(s.playing)
    next.delete(soundId)
    return { playing: next }
  }),
  setMasterVolume: (v) => set({ masterVolume: v }),
  setOutputDevice: (id) => set({ outputDeviceId: id }),
  addToRecent: (sound) => set((s) => ({
    recentlyPlayed: [sound, ...s.recentlyPlayed.filter(x => x.id !== sound.id)].slice(0, 50)
  })),
  stopAll: () => set({ playing: new Map() }),
}))
