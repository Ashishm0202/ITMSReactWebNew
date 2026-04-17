import { db } from './db'

export const cache = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const entry = await db.cache.get(key)
      if (!entry) return null
      if (Date.now() > entry.expiresAt) {
        // Do NOT delete here — preserve the entry so getStale can still serve it
        // as an offline/error fallback. The entry will be overwritten by cache.set
        // on the next successful fetch.
        return null
      }
      return entry.data as T
    } catch {
      return null
    }
  },

  /** Returns cached data even if TTL has expired — used as offline fallback */
  async getStale<T>(key: string): Promise<T | null> {
    try {
      const entry = await db.cache.get(key)
      if (!entry) return null
      return entry.data as T
    } catch {
      return null
    }
  },

  async set<T>(key: string, data: T, ttlMs: number): Promise<void> {
    try {
      await db.cache.put({ key, data, expiresAt: Date.now() + ttlMs })
    } catch {
      // quota exceeded — silently skip caching
    }
  },

  async remove(key: string): Promise<void> {
    await db.cache.delete(key)
  },

  async clearAll(): Promise<void> {
    await db.cache.clear()
  },

  /** Remove only entries whose TTL has expired — safe to call periodically */
  async clearExpired(): Promise<void> {
    await db.cache.where('expiresAt').below(Date.now()).delete()
  },
}
