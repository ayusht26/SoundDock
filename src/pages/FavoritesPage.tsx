import { useFavoritesStore } from '../store/favoritesStore'
import { SoundGrid } from '../components/soundboard/SoundGrid'
import { Heart } from 'lucide-react'
import { useSoundsStore } from '../store/soundsStore'
import { useEffect } from 'react'

export function FavoritesPage() {
  const { favorites } = useFavoritesStore()
  const { registerSounds } = useSoundsStore()

  useEffect(() => {
    if (favorites.length > 0) {
      registerSounds(favorites)
    }
  }, [favorites, registerSounds])

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b border-white/5 shrink-0">
        <h1 className="font-mono text-lg font-medium text-white flex items-center gap-2">
          <Heart className="size-4 text-[#eb459e]" />
          Favorites
        </h1>
        <p className="text-sm text-[#72767d] mt-0.5">
          {favorites.length} saved {favorites.length === 1 ? 'sound' : 'sounds'}
        </p>
      </div>
      <div className="flex-1 overflow-auto">
        <SoundGrid sounds={favorites} isLoading={false} />
      </div>
    </div>
  )
}

