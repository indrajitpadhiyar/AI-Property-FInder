import Redis from "ioredis";
import { NODE_ENV, REDIS_URL } from "../env/env.js";

/**
 * In-memory Redis-compatible fallback used ONLY in non-production when REDIS_URL is unset.
 */
function createMemoryStore() {
  const store = new Map();

  function getEntry(key) {
    const entry = store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() >= entry.expiresAt) {
      store.delete(key);
      return null;
    }
    return entry;
  }

  return {
    isMemoryFallback: true,
    async get(key) {
      return getEntry(key)?.value ?? null;
    },
    async set(key, value, ...args) {
      let ttlSeconds = null;
      let nx = false;
      for (let i = 0; i < args.length; i++) {
        const token = String(args[i]).toUpperCase();
        if (token === "EX" && args[i + 1] !== undefined) {
          ttlSeconds = Number(args[i + 1]);
          i++;
        } else if (token === "NX") {
          nx = true;
        }
      }
      if (nx && getEntry(key) !== null) return null;
      const expiresAt = ttlSeconds && ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null;
      store.set(key, { value: String(value), expiresAt });
      return "OK";
    },
    async del(...keys) {
      let count = 0;
      for (const k of keys) {
        if (store.delete(k)) count++;
      }
      return count;
    },
    async ttl(key) {
      const entry = getEntry(key);
      if (!entry) return -2;
      if (!entry.expiresAt) return -1;
      return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
    },
    async quit() {
      store.clear();
    },
  };
}

let client;

export function getRedisClient() {
  if (client) return client;

  if (!REDIS_URL) {
    if (NODE_ENV === "production") {
      throw new Error("REDIS_URL must be configured in production for OTP storage.");
    }
    client = createMemoryStore();
    return client;
  }

  client = new Redis(REDIS_URL, {
    maxRetriesPerRequest: 1,
    connectTimeout: 2500,
    commandTimeout: 1500,
    enableReadyCheck: true,
    lazyConnect: true,
  });
  client.on("error", (err) => {
    console.error("Redis connection error", err.code || err.message);
  });
  return client;
}
