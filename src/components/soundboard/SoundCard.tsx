import { Heart, Play, Square } from 'lucide-react'
import { Sound } from '../../types/sound'
import { clsx } from 'clsx'
import { audioEngine } from '../../services/audio/AudioEngine'
import { useAudioStore } from '../../store/audioStore'
import { useSettingsStore } from '../../store/settingsStore'
import { useFavoritesStore } from '../../store/favoritesStore'
import { useState } from 'react'

export function WaveformBars() {
  return (
    <div className="flex items-end gap-[2px] h-4">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className={clsx('w-1 bg-accent rounded-full', `animate-wave-${i}`)}
        />
      ))}
    </div>
  )
}

interface SoundCardProps {
  sound: Sound
}

export function SoundCard({ sound }: SoundCardProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const { addPlaying, removePlaying, addToRecent } = useAudioStore()
  const { masterVolume } = useSettingsStore()
  const { toggle, isFavorited } = useFavoritesStore()

  const favorited = isFavorited(sound.id)

  const togglePlay = () => {
    if (isPlaying) {
      audioEngine.stop(sound.id)
      removePlaying(sound.id)
      setIsPlaying(false)
    } else {
      setIsPlaying(true)
      addToRecent(sound)
      addPlaying({
        soundId: sound.id,
        startedAt: Date.now(),
        volume: masterVolume,
        howlId: 0,
      })
      audioEngine.play(sound, masterVolume, () => {
        removePlaying(sound.id)
        setIsPlaying(false)
      })
    }
  }

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation()
    toggle(sound)
  }

  return (
    <div
      onClick={togglePlay}
      className={clsx(
        'group cursor-pointer rounded-xl p-4 transition-all duration-200 min-h-[110px] flex flex-col justify-between relative select-none',
        isPlaying
          ? 'bg-[#1a2040] border border-accent shadow-glow-playing'
          : 'bg-[#1e2535] border border-white/5 hover:scale-[1.02] hover:border-white/15 hover:shadow-lg'
      )}
    >
      {/* Top row: waveform/play + heart */}
      <div className="flex justify-between items-start mb-2">
        <div className="h-6 flex items-center">
          {isPlaying ? (
            <WaveformBars />
          ) : (
            <Play className="size-5 text-muted group-hover:text-accent transition-colors" />
          )}
        </div>
        <button
          onClick={handleFavorite}
          className={clsx(
            'transition-all duration-150 hover:scale-125',
            favorited ? 'text-[#eb459e]' : 'text-muted hover:text-[#eb459e]'
          )}
        >
          <Heart className={clsx('size-4', favorited && 'fill-current')} />
        </button>
      </div>

      {/* Title */}
      <div className="flex-1 mb-1">
        <h3
          className={clsx(
            'text-sm font-semibold line-clamp-2 leading-snug',
            isPlaying ? 'text-accent' : 'text-white'
          )}
        >
          {sound.title}
        </h3>
      </div>

      {/* Bottom row: duration or stop */}
      <div className="flex items-center justify-between pt-2 border-t border-white/5">
        <span className="font-mono text-xs text-muted">
          {sound.duration ? `${sound.duration.toFixed(1)}s` : ''}
        </span>
        {isPlaying && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              audioEngine.stop(sound.id)
              removePlaying(sound.id)
              setIsPlaying(false)
            }}
            className="flex items-center gap-1 text-xs text-[#ed4245] hover:text-[#ed4245]/80 transition-colors"
          >
            <Square className="size-3 fill-current" />
            Stop
          </button>
        )}
      </div>
    </div>
  )
}
