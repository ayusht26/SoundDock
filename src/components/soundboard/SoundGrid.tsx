import { SoundCard } from './SoundCard'
import { Sound } from '../../types/sound'
import { SearchX } from 'lucide-react'

interface SoundGridProps {
  sounds: Sound[]
  isLoading?: boolean
}

export function SoundGrid({
  sounds,
  isLoading,
}: SoundGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 p-6">
        {Array.from({ length: 15 }).map((_, i) => (
          <div
            key={i}
            className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 animate-pulse min-h-[120px]"
          >
            <div className="w-10 h-10 rounded-xl bg-zinc-800 mb-4" />
            <div className="h-4 bg-zinc-800 rounded mb-2" />
            <div className="h-3 bg-zinc-800 rounded w-2/3" />
          </div>
        ))}
      </div>
    )
  }

  if (sounds.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-500">
        <SearchX className="w-12 h-12 mb-4 opacity-20" />
        <p>No sounds found</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 p-6">
      {sounds.map((sound) => (
        <SoundCard
          key={sound.id}
          sound={sound}
        />
      ))}
    </div>
  )
}