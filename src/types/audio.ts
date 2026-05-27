export interface AudioDevice {
  deviceId: string
  label: string
  kind: 'audioinput' | 'audiooutput'
}

export interface PlaybackState {
  soundId: string
  startedAt: number
  volume: number
  howlId: number
}
