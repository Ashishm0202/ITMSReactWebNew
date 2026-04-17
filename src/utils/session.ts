import { db } from './db'

export const session = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const entry = await db.session.get(key)
      return entry ? (entry.value as T) : null
    } catch {
      return null
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    await db.session.put({ key, value })
  },

  async remove(key: string): Promise<void> {
    await db.session.delete(key)
  },
}
