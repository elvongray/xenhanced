type CacheEntry<TValue> = {
  value: TValue
  expiresAt: number
  lastAccessedAt: number
}

export type SessionCacheOptions = {
  namespace: string
  maxEntries: number
}

export class SessionCache<TValue> {
  private readonly entries = new Map<string, CacheEntry<TValue>>()
  private readonly options: SessionCacheOptions

  constructor(options: SessionCacheOptions) {
    this.options = options
  }

  get(key: string) {
    const namespacedKey = this.getNamespacedKey(key)
    const entry = this.entries.get(namespacedKey)

    if (!entry) {
      return undefined
    }

    const now = Date.now()

    if (entry.expiresAt <= now) {
      this.entries.delete(namespacedKey)
      return undefined
    }

    entry.lastAccessedAt = now
    return entry.value
  }

  set(key: string, value: TValue, ttlMs: number) {
    const now = Date.now()
    this.entries.set(this.getNamespacedKey(key), {
      value,
      expiresAt: now + ttlMs,
      lastAccessedAt: now,
    })
    this.enforceSizeLimit()
  }

  delete(key: string) {
    this.entries.delete(this.getNamespacedKey(key))
  }

  clear() {
    this.entries.clear()
  }

  private getNamespacedKey(key: string) {
    return `${this.options.namespace}:${key}`
  }

  private enforceSizeLimit() {
    if (this.entries.size <= this.options.maxEntries) {
      return
    }

    // Drop the least recently used entries first when the cache is full.
    const entriesByAccessTime = [...this.entries.entries()].sort(
      ([, first], [, second]) => first.lastAccessedAt - second.lastAccessedAt,
    )
    const deleteCount = this.entries.size - this.options.maxEntries

    for (const [key] of entriesByAccessTime.slice(0, deleteCount)) {
      this.entries.delete(key)
    }
  }
}
