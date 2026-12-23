// RESPONSIBILITY: Builds hardened ioredis connection options with TLS parity for production (Rule 0G-C & Rule 13).
// FLOW: AppConfigService -> RedisConfig -> RedisClientService / BullMQ / Socket.IO Redis adapter.

import { readFileSync } from 'node:fs';

import { Injectable } from '@nestjs/common';

import type { RedisOptions } from 'ioredis';

import { AppConfigService } from '@/core/config/app-config.service';

/**
 * Centralized Redis configuration builder shared across cache, locks, BullMQ, Streams, and Pub/Sub.
 * Ensures production always enforces TLS (`rediss://`) and optional custom CA verification.
 */
@Injectable()
export class RedisConfig {
  constructor(private readonly appConfig: AppConfigService) {}

  /**
   * Returns true when Redis plumbing is enabled via REDIS_ENABLED.
   */
  isEnabled(): boolean {
    return this.appConfig.get('REDIS_ENABLED');
  }

  /**
   * Returns the configured global key namespace prefix.
   */
  getKeyPrefix(): string {
    return `${this.appConfig.get('REDIS_KEY_PREFIX')}:`;
  }

  /**
   * Returns the configured Redis URL (rediss:// in production).
   */
  getUrl(): string {
    return this.appConfig.get('REDIS_URL');
  }

  /**
   * Builds ioredis options enforcing bounded retries and TLS CA loading when specified.
   */
  buildOptions(): RedisOptions {
    const url = this.getUrl();
    const caPath = this.appConfig.get('REDIS_TLS_CA_CERT_PATH');
    const usesTls = url.startsWith('rediss://');

    return {
      keyPrefix: this.getKeyPrefix(),
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy: (times: number): number | null => {
        if (times > 10 && this.appConfig.isProduction()) {
          return null;
        }
        return Math.min(times * 200, 3_000);
      },
      ...(usesTls
        ? {
            tls: caPath
              ? { ca: readFileSync(caPath), rejectUnauthorized: true }
              : { rejectUnauthorized: true },
          }
        : {}),
    };
  }
}
