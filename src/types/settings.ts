export interface AppSettings {
  defaultMicDeviceId: string
  defaultOutputDeviceId: string
  masterVolume: number
  micVolume: number
  soundboardVolume: number
  hotkeys: Record<string, string>
  cacheDir: string
  maxCacheSizeMB: number
  autoDownload: boolean
  animationsEnabled: boolean
  compactMode: boolean
  routeToMic: boolean
  startMinimized: boolean
}
