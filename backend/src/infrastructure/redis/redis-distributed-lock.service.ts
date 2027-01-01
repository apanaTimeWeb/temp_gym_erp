// RESPONSIBILITY: Provides atomic Redis distributed locking via SET NX PX + Lua compare-and-delete (Rules 0G-C, 41, 103).
// FLOW: Critical section -> acquire(key, ttlMs) -> execute mutation -> release(key, token) safely.

import { Injectable } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

/** Lua script guaranteeing a caller can release ONLY a lock whose token matches its own. */
const RELEASE_LOCK_LUA = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end
`;

/** Acquired lock handle passed back to release(). */
export interface DistributedLockHandle {
  readonly key: string;
  readonly token: string;
}

/**
 * Redis distributed lock primitive preventing concurrent double-processing (payments, idempotency, cron).
 * Note: For DB balance mutations, always pair with PostgreSQL pessimistic locking (Rule 41).
 */
@Injectable()
export class RedisDistributedLockService {
  constructor(private readonly redisClient: RedisClientService) {}

  /**
   * Attempts to acquire an exclusive lock key atomically with TTL expiry.
   *
   * @param key - Deterministic lock key (e.g. "lock:idempotency:{hash}").
   * @param ttlMs - Lock auto-expiry TTL in milliseconds.
   * @returns DistributedLockHandle when acquired; null if already held.
   */
  async acquire(key: string, ttlMs: number): Promise<DistributedLockHandle | null> {
    const client = await this.redisClient.getClient();
    const token = generateUuidV4();
    if (!client) {
      // Non-production noop fallback when REDIS_ENABLED=false (Rule 0G-C).
      return { key, token };
    }

    const result = await client.set(key, token, 'PX', Math.max(500, Math.trunc(ttlMs)), 'NX');
    return result === 'OK' ? { key, token } : null;
  }

  /**
   * Releases an acquired lock atomically only if the caller still owns the token.
   */
  async release(handle: DistributedLockHandle): Promise<void> {
    const client = await this.redisClient.getClient();
    if (!client) {
      return;
    }
    await client.eval(RELEASE_LOCK_LUA, 1, handle.key, handle.token);
  }
}
