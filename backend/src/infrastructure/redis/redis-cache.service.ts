// RESPONSIBILITY: Implements opt-in GET read-through Redis caching with deterministic keys and explicit invalidation (Rules 0G-C & 106).
// FLOW: Read query -> get() (HIT/MISS/BYPASS); Orchestrator afterCommit -> del() / delMany().

import { Injectable } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

/** Cache lookup result distinguishing HIT, MISS, and non-prod BYPASS (Rule 0G-C). */
export interface CacheLookupResult<T> {
  readonly status:
    | typeof CACHE_HEADER_VALUES.HIT
    | typeof CACHE_HEADER_VALUES.MISS
    | typeof CACHE_HEADER_VALUES.BYPASS;
  readonly value: T | null;
}

/**
 * Business GET read-through cache helper.
 * CRITICAL (Rule 106): Trigger del()/delMany() ONLY from UnitOfWork onAfterCommit hooks — never pre-commit.
 */
@Injectable()
export class RedisCacheService {
  constructor(private readonly redisClient: RedisClientService) {}

  /**
   * Builds a deterministic tenant-scoped cache key following [role]:[domain]:[submodule]:{gymId}:{key}.
   */
  buildKey(namespace: string, tenantOrGlobal: string, identifier: string): string {
    return `cache:${namespace}:${tenantOrGlobal}:${identifier}`;
  }

  /**
   * Fetches and JSON-deserializes a cached value by deterministic key.
   */
  async get<T>(key: string): Promise<CacheLookupResult<T>> {
    const client = await this.redisClient.getClient();
    if (!client) {
      return { status: CACHE_HEADER_VALUES.BYPASS, value: null };
    }
    const raw = await client.get(key);
    if (raw === null) {
      return { status: CACHE_HEADER_VALUES.MISS, value: null };
    }
    return { status: CACHE_HEADER_VALUES.HIT, value: JSON.parse(raw) as T };
  }

  /**
   * Stores a serialized cache value with explicit positive TTL in seconds.
   */
  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    const client = await this.redisClient.getClient();
    if (!client) {
      return;
    }
    await client.set(key, JSON.stringify(value), 'EX', Math.max(1, Math.trunc(ttlSeconds)));
  }

  /**
   * Deletes one or more cache keys (call strictly inside UnitOfWork afterCommit — Rule 106).
   */
  async delMany(keys: readonly string[]): Promise<void> {
    if (keys.length === 0) {
      return;
    }
    const client = await this.redisClient.getClient();
    if (!client) {
      return;
    }
    await client.del(...keys);
  }
}
