import { useState, useEffect, useCallback, useRef } from 'react'

interface Options {
  skip?: boolean
  noCache?: boolean // kept for API compatibility, has no effect
  ttlMs?: number   // kept for API compatibility, has no effect
}

export function useCachedFetch<T>(
  _cacheKey: string,
  fetcher: () => Promise<T>,
  options: Options = {}
) {
  const { skip = false } = options

  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(!skip)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (skip) return
    setLoading(true)
    setError(null)
    try {
      const result = await fetcherRef.current()
      setData(result)
    } catch (err: any) {
      setError(err?.message ?? 'Failed to load data.')
    } finally {
      setLoading(false)
    }
  }, [skip])

  useEffect(() => {
    load()
  }, [load])

  const refresh = useCallback(() => load(), [load])
  const invalidate = useCallback(() => Promise.resolve(), [])

  return { data, loading, error, refresh, invalidate }
}
