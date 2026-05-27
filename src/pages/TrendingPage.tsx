import { useQuery } from '@tanstack/react-query'
import { getTrending } from '../services/scraper/MyinstantsScraper'
import { SoundGrid } from '../components/soundboard/SoundGrid'
import { RefreshCw, AlertCircle } from 'lucide-react'
import { useSoundsStore } from '../store/soundsStore'
import { useEffect } from 'react'

export function TrendingPage() {
  const { registerSounds } = useSoundsStore()
  const { data: sounds = [], isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['trending'],
    queryFn: getTrending,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  })

  // Register sounds so hotkeys can find them
  useEffect(() => {
    if (sounds.length > 0) {
      registerSounds(sounds)
    }
  }, [sounds, registerSounds])

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b border-white/5 shrink-0 flex items-center justify-between">
        <div>
          <h1 className="font-mono text-lg font-medium text-white">Trending Sounds</h1>
          <p className="text-sm text-[#72767d] mt-0.5">Popular sounds right now</p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-1.5 text-xs text-[#72767d] hover:text-white transition-colors px-3 py-1.5 rounded-md hover:bg-white/5"
        >
          <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mx-6 mt-4 p-4 bg-[#ed4245]/10 border border-[#ed4245]/20 rounded-lg flex items-center gap-3 shrink-0">
          <AlertCircle className="size-4 text-[#ed4245] shrink-0" />
          <div>
            <div className="text-sm text-[#ed4245] font-medium">Failed to load sounds</div>
            <div className="text-xs text-[#72767d] mt-0.5">
              {error instanceof Error ? error.message : 'Check your connection and try again.'}
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto">
        <SoundGrid sounds={sounds} isLoading={isLoading} />
      </div>
    </div>
  )
}
