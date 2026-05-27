import { create } from 'zustand'

type Page = 'trending' | 'favorites' | 'recent' | 'downloads' | 'uploads' | 'settings'

interface UIStore {
  currentPage: Page
  sidebarCollapsed: boolean
  playerCollapsed: boolean
  setPage: (page: Page) => void
  toggleSidebar: () => void
  togglePlayer: () => void
}

export const useUIStore = create<UIStore>((set) => ({
  currentPage: 'trending',
  sidebarCollapsed: false,
  playerCollapsed: false,
  setPage: (currentPage) => set({ currentPage }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  togglePlayer: () => set((s) => ({ playerCollapsed: !s.playerCollapsed })),
}))
