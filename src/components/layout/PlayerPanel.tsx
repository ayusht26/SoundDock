import { Volume2, Mic, PlaySquare, StopCircle, Clock } from 'lucide-react'
import { Slider } from '../ui/slider'
import { useSettingsStore } from '../../store/settingsStore'
import { useAudioStore } from '../../store/audioStore'
import { audioEngine } from '../../services/audio/AudioEngine'
import { Sound } from '../../types/sound'

export function PlayerPanel() {
  const { masterVolume, micVolume, soundboardVolume, updateSettings } = useSettingsStore()
  const { playing, recentlyPlayed, stopAll, addPlaying, removePlaying, addToRecent } = useAudioStore()

  const playSound = (sound: Sound) => {
    addToRecent(sound)
    addPlaying({ soundId: sound.id, startedAt: Date.now(), volume: masterVolume, howlId: 0 })
    audioEngine.play(sound, masterVolume, () => removePlaying(sound.id))
  }

  const activeSounds = Array.from(playing.values())

  const handleStopAll = () => {
    audioEngine.stopAll()
    stopAll()
  }

  return (
    <aside className="w-[280px] bg-[#161b27] border-l border-white/5 flex flex-col shrink-0">
      {/* Now Playing */}
      <div className="p-4 border-b border-white/5">
        <h3 className="font-mono text-sm text-white mb-3 flex items-center gap-2">
          <PlaySquare className="size-4 text-accent" />
          Now Playing
          {activeSounds.length > 0 && (
            <span className="ml-auto bg-accent/20 text-accent text-xs font-mono px-1.5 py-0.5 rounded">
              {activeSounds.length}
            </span>
          )}
        </h3>
        <div className="bg-[#0f1117] rounded-lg border border-white/5 min-h-[80px] flex flex-col">
          {activeSounds.length === 0 ? (
            <div className="flex items-center justify-center flex-1 text-muted text-sm py-6">
              No active sounds
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {activeSounds.map((s) => (
                <div key={s.soundId} className="px-3 py-2 flex items-center gap-2">
                  <div className="flex items-end gap-[2px] h-3 shrink-0">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`w-1 bg-accent rounded-full animate-wave-${i}`}
                        style={{ height: `${40 + i * 20}%` }}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-white truncate">{s.soundId}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Played */}
      <div className="flex-1 p-4 overflow-y-auto">
        <h3 className="font-mono text-sm text-white mb-3 flex items-center gap-2">
          <Clock className="size-4 text-muted" />
          Recently Played
        </h3>
        {recentlyPlayed.length === 0 ? (
          <div className="text-sm text-muted">History empty.</div>
        ) : (
          <div className="space-y-1">
            {recentlyPlayed.slice(0, 10).map((sound) => (
              <button
                key={sound.id}
                onClick={() => playSound(sound)}
                className="w-full text-left px-3 py-2 rounded-md hover:bg-white/5 transition-colors flex items-center gap-2 cursor-pointer group"
                title={`Play ${sound.title}`}
              >
                <Volume2 className="size-3 text-muted group-hover:text-accent transition-colors shrink-0" />
                <span className="text-xs text-[#b9bbbe] truncate group-hover:text-white transition-colors">{sound.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-white/5 flex flex-col gap-4">
        <button
          onClick={handleStopAll}
          className="w-full bg-[#ed4245]/10 hover:bg-[#ed4245]/20 text-[#ed4245] border border-[#ed4245]/20 rounded-md py-2 text-sm font-medium transition-colors flex items-center justify-center gap-2"
        >
          <StopCircle className="size-4" />
          Stop All
        </button>

        {/* Volume Sliders */}
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted flex items-center gap-1.5">
                <Volume2 className="size-3" />
                Master
              </span>
              <span className="font-mono text-white">{Math.round(masterVolume * 100)}%</span>
            </div>
            <Slider
              value={[masterVolume * 100]}
              max={100}
              step={1}
              onValueChange={([val]) => {
                updateSettings({ masterVolume: val / 100 })
                audioEngine.setMasterVolume(val / 100)
              }}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted flex items-center gap-1.5">
                <Mic className="size-3" />
                Mic
              </span>
              <span className="font-mono text-white">{Math.round(micVolume * 100)}%</span>
            </div>
            <Slider
              value={[micVolume * 100]}
              max={100}
              step={1}
              onValueChange={([val]) => updateSettings({ micVolume: val / 100 })}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted flex items-center gap-1.5">
                <Volume2 className="size-3" />
                Sounds
              </span>
              <span className="font-mono text-white">{Math.round(soundboardVolume * 100)}%</span>
            </div>
            <Slider
              value={[soundboardVolume * 100]}
              max={100}
              step={1}
              onValueChange={([val]) => updateSettings({ soundboardVolume: val / 100 })}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </aside>
  )
}
