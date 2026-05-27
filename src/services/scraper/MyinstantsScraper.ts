import { invoke } from '@tauri-apps/api/core'
import { Sound } from '../../types/sound'
import { useSoundsStore } from '../../store/soundsStore'

interface RawSound {
  id: string
  title: string
  mp3_url: string
  page_url: string
}

function toSound(raw: RawSound): Sound {
  return {
    id: raw.id,
    title: raw.title,
    mp3Url: raw.mp3_url,
    pageUrl: raw.page_url,
    isCached: false,
    isFavorited: false,
    isPlaying: false,
    source: 'myinstants',
  }
}

export async function searchSounds(query: string): Promise<Sound[]> {
  const results = await invoke<RawSound[]>('search_sounds', { query })
  const mapped = results.map(toSound)
  if (mapped.length > 0) {
    useSoundsStore.getState().registerSounds(mapped)
  }
  return mapped
}

export async function getTrending(): Promise<Sound[]> {
  const results = await invoke<RawSound[]>('get_trending')
  const mapped = results.map(toSound)
  if (mapped.length > 0) {
    useSoundsStore.getState().registerSounds(mapped)
  }
  return mapped
}
