export interface Sound {
  id: string
  title: string
  mp3Url: string
  pageUrl: string
  duration?: number
  isCached: boolean
  isFavorited: boolean
  isPlaying: boolean
  cachedPath?: string
  source: 'myinstants' | 'upload'
  addedAt?: number
}

export interface CachedSound extends Sound {
  cachedAt: number
  fileSize: number
  localPath: string
}
