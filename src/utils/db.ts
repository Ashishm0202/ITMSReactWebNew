import Dexie, { Table } from 'dexie'

export interface CacheEntry {
  key: string
  data: unknown
  expiresAt: number
}

export interface SessionEntry {
  key: string
  value: unknown
}

class ItmsWebDB extends Dexie {
  cache!: Table<CacheEntry, string>
  session!: Table<SessionEntry, string>

  constructor() {
    super('itmsweb')
    this.version(1).stores({
      cache: 'key, expiresAt',
      session: 'key',
    })
  }
}

export const db = new ItmsWebDB()
