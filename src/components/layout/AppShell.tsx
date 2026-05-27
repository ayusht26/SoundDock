import { motion, AnimatePresence } from 'framer-motion'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { PlayerPanel } from './PlayerPanel'
import { useUIStore } from '../../store/uiStore'
import { useSearchStore } from '../../store/searchStore'
import { useAudioMixer } from '../../hooks/useAudioMixer'
import { TrendingPage } from '../../pages/TrendingPage'
import { FavoritesPage } from '../../pages/FavoritesPage'
import { RecentPage } from '../../pages/RecentPage'
import { SettingsPage } from '../../pages/SettingsPage'
import { UploadsPage } from '../../pages/UploadsPage'
import { SoundGrid } from '../soundboard/SoundGrid'

const pageMap: Record<string, React.ComponentType> = {
  trending: TrendingPage,
  favorites: FavoritesPage,
  recent: RecentPage,
  // downloads: DownloadsPage,
  uploads: UploadsPage,
  settings: SettingsPage,
}

export function AppShell() {
  const { currentPage, playerCollapsed } = useUIStore()
  const { query, results, isLoading } = useSearchStore()
  const PageComponent = pageMap[currentPage]

  // Manages mic passthrough + soundboard mixing to VB-CABLE
  useAudioMixer()

  const isSearching = query.trim().length > 0
  const pageKey = isSearching ? `search:${query}` : currentPage

  return (
    <div className="flex flex-col h-screen bg-[#0f1117] overflow-hidden">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={pageKey}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="h-full"
            >
              {isSearching ? (
                <div className="h-full flex flex-col">
                  <div className="px-6 py-4 border-b border-white/5 shrink-0">
                    <h1 className="font-mono text-lg font-medium text-white">
                      Search Results
                    </h1>
                    <p className="text-sm text-[#72767d] mt-0.5">
                      {isLoading
                        ? 'Searching...'
                        : `${results.length} results for "${query}"`}
                    </p>
                  </div>
                  <div className="flex-1 overflow-auto">
                    <SoundGrid sounds={results} isLoading={isLoading} />
                  </div>
                </div>
              ) : (
                <PageComponent />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
        {!playerCollapsed && <PlayerPanel />}
      </div>
    </div>
  )
}
