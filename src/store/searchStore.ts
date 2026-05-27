import { create } from 'zustand'
import { Sound } from '../types/sound'

interface SearchStore {
  query: string
  results: Sound[]
  isLoading: boolean
  hasSearched: boolean
  setQuery: (q: string) => void
  setResults: (r: Sound[]) => void
  setLoading: (v: boolean) => void
}

export const useSearchStore = create<SearchStore>((set) => ({
  query: '',
  results: [],
  isLoading: false,
  hasSearched: false,
  setQuery: (query) => set({ query }),
  setResults: (results) => set({ results, hasSearched: true }),
  setLoading: (isLoading) => set({ isLoading }),
}))
