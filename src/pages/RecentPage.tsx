import { useAudioStore } from '../store/audioStore'
import { SoundGrid } from '../components/soundboard/SoundGrid'
import { Clock } from 'lucide-react'

export function RecentPage() {
  const { recentlyPlayed } = useAudioStore()

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b border-white/5 shrink-0">
        <h1 className="font-mono text-lg font-medium text-white flex items-center gap-2">
          <Clock className="size-4 text-muted" />
          Recent
        </h1>
        <p className="text-sm text-[#72767d] mt-0.5">
          {recentlyPlayed.length} sounds played recently
        </p>
      </div>
      <div className="flex-1 overflow-auto">
        <SoundGrid sounds={recentlyPlayed} isLoading={false} />
      </div>
    </div>
  )
}
