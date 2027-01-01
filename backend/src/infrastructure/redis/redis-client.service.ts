// RESPONSIBILITY: Owns the shared ioredis client lifecycle with dev-only noop guard & prod fail-fast (Rules 0G-C, 25).
// FLOW: RedisConfig -> RedisClientService -> Cache, Lock, Streams, Pub/Sub, Rate Limiter, Idempotency.

import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

import Redis from 'ioredis';

import { AppConfigService } from '@/core/config/app-config.service';

import { RedisConfig } from '@/infrastructure/config/redis.config';

/**
 * Manages a singleton ioredis connection with graceful shutdown (Rule 25).
 * When REDIS_ENABLED=false outside production, returns null so callers execute documented dev noop behavior.
 * Production ALWAYS fails fast at Zod env validation if REDIS_ENABLED is false (Rule 0G-C).
 */
@Injectable()
export class RedisClientService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisClientService.name);
  private client: Redis | null = null;
  private initPromise: Promise<Redis | null> | null = null;

  constructor(
    private readonly redisConfig: RedisConfig,
    private readonly appConfig: AppConfigService,
  ) {}

  /**
   * Returns true when Redis is enabled in configuration.
   */
  isEnabled(): boolean {
    return this.redisConfig.isEnabled();
  }

  /**
   * Returns an initialized ioredis client, or null strictly in non-production when REDIS_ENABLED=false.
   */
  async getClient(): Promise<Redis | null> {
    if (!this.redisConfig.isEnabled()) {
      if (this.appConfig.isProduction()) {
        throw new Error('Fatal configuration error: Redis cannot be disabled in production.');
      }
      return null;
    }

    if (this.client && this.client.status === 'ready') {
      return this.client;
    }

    if (!this.initPromise) {
      this.initPromise = this.connect().finally(() => {
        this.initPromise = null;
      });
    }
    return this.initPromise;
  }

  /**
   * Lightweight readiness probe verifying Redis PING response.
   * BUG-0317: Mark non-prod disabled Redis as degraded=true so /health/ready & /health/deep never emit false-positive 'ok'.
   */
  async checkHealth(): Promise<{ healthy: boolean; detail: string; degraded?: boolean }> {
    if (!this.redisConfig.isEnabled()) {
      return {
        healthy: !this.appConfig.isProduction(),
        degraded: true,
        detail: 'Redis disabled (non-prod noop)',
      };
    }
    try {
      const redis = await this.getClient();
      const pong = redis ? await redis.ping() : '';
      return {
        healthy: pong === 'PONG',
        detail: pong === 'PONG' ? 'Redis reachable' : 'Redis ping failed',
      };
    } catch {
      return { healthy: false, detail: 'Redis unreachable' };
    }
  }

  /**
   * Disconnects Redis gracefully on SIGINT/SIGTERM (Rule 25).
   */
  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
      this.logger.log('Redis client disconnected gracefully.');
    }
  }

  private async connect(): Promise<Redis> {
    const instance = new Redis(this.redisConfig.getUrl(), this.redisConfig.buildOptions());
    instance.on('error', (err: Error) => {
      this.logger.error(`Redis connection error: ${err.message}`);
    });
    await instance.connect();
    this.client = instance;
    this.logger.log('Redis client connected.');
    return instance;
  }
}
