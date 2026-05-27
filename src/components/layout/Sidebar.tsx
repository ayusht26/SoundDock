import { useUIStore } from '../../store/uiStore'
import { useSettingsStore } from '../../store/settingsStore'
import { useSearchStore } from '../../store/searchStore'
import { TrendingUp, Heart, Clock, Upload, Settings, Activity, Radio } from 'lucide-react'
import { motion } from 'framer-motion'
import { clsx } from 'clsx'

const navItems = [
  { id: 'trending', label: 'Trending', icon: TrendingUp },
  { id: 'favorites', label: 'Favorites', icon: Heart },
  { id: 'recent', label: 'Recent', icon: Clock },
  { id: 'uploads', label: 'My Sounds', icon: Upload },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const

export function Sidebar() {
  const { currentPage, setPage, sidebarCollapsed } = useUIStore()
  const { routeToMic } = useSettingsStore()
  const { setQuery } = useSearchStore()

  const handleNavClick = (pageId: typeof navItems[number]['id']) => {
    setQuery('') // Clear search so the clicked page is shown
    setPage(pageId)
  }

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 64 : 240 }}
      className="flex flex-col border-r border-white/5 bg-[#161b27]"
    >
      <div className="h-14 flex items-center px-4 border-b border-white/5 shrink-0">
        <Activity className="text-accent shrink-0 size-6" />
        {!sidebarCollapsed && (
          <span className="ml-3 font-mono font-medium text-white truncate">SoundDock</span>
        )}
      </div>

      <div className="flex-1 py-4 flex flex-col gap-1 px-2 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = currentPage === item.id
          const Icon = item.icon
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={clsx(
                'flex items-center h-10 px-2 rounded-md transition-all duration-150',
                isActive
                  ? 'bg-accent/10 text-white relative'
                  : 'text-[#b9bbbe] hover:bg-white/5 hover:text-white'
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1 bottom-1 w-[3px] bg-accent rounded-r-full" />
              )}
              <Icon className="size-5 shrink-0 ml-1" />
              {!sidebarCollapsed && (
                <span className="ml-3 text-sm truncate">{item.label}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Mic routing status indicator */}
      <div className="p-4 border-t border-white/5 flex items-center gap-3">
        {routeToMic ? (
          <>
            <Radio className="size-4 text-[#57f287] shrink-0 animate-pulse" />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-xs text-[#57f287] font-medium truncate">Routing Active</div>
                <div className="text-[10px] text-[#72767d] truncate">Mic + sounds → Discord</div>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="w-2 h-2 rounded-full bg-[#72767d] shrink-0" />
            {!sidebarCollapsed && (
              <span className="text-xs text-muted truncate">Routing off</span>
            )}
          </>
        )}
      </div>
    </motion.aside>
  )
}
