/**
 * Lightweight in-memory TTL cache with inflight request deduplication.
 * Prevents redundant external API & Gemini calls under concurrent load.
 */
export class MemoryCache {
  constructor({ maxEntries = 500 } = {}) {
    this.store = new Map();
    this.inflight = new Map();
    this.maxEntries = maxEntries;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key, value, ttlMs = 300_000) {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  async getOrSet(key, ttlMs, fetcher) {
    const cached = this.get(key);
    if (cached !== null) {
      return { value: cached, cached: true };
    }

    if (this.inflight.has(key)) {
      const value = await this.inflight.get(key);
      return { value, cached: true };
    }

    const promise = (async () => {
      try {
        const result = await fetcher();
        this.set(key, result, ttlMs);
        return result;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    const value = await promise;
    return { value, cached: false };
  }

  clear() {
    this.store.clear();
    this.inflight.clear();
  }
}

export const environmentalCache = new MemoryCache({ maxEntries: 600 });
