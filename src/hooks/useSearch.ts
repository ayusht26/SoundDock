import { useCallback, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchSounds } from '../services/scraper/MyinstantsScraper'
import { useSearchStore } from '../store/searchStore'
import { debounce } from '../utils/debounce'

export function useSearch() {
  const { query, setQuery, setResults, setLoading } = useSearchStore()
  const debouncedQueryRef = useRef(query)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSearch = useCallback(
    debounce(async (q: string) => {
      if (q.trim().length <= 1) {
        setResults([])
        setLoading(false)
        return
      }
      debouncedQueryRef.current = q
      setLoading(true)
      try {
        const results = await searchSounds(q)
        setResults(results)
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 400),
    []
  )

  const onChange = (q: string) => {
    setQuery(q)
    if (q.trim().length <= 1) {
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    debouncedSearch(q)
  }

  return { query, onChange }
}
