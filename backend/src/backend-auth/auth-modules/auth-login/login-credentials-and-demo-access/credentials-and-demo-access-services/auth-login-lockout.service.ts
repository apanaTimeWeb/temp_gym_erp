// RESPONSIBILITY: Enforces Redis-backed brute-force failed-login lockout policy (Rule 54).
// FLOW: LoginOrchestrator checks isLocked() before verifyPassword(), increments on failure, resets on success.

import { Injectable } from '@nestjs/common';

import { AppConfigService } from '@/core/config/app-config.service';
import { computePayloadHash } from '@/core/utils/uuid.utils';

import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

/** Tracks per-account failed login attempts without storing raw email addresses in Redis keys. */
@Injectable()
export class AuthLoginLockoutService {
  constructor(
    private readonly redisClient: RedisClientService,
    private readonly appConfig: AppConfigService,
  ) {}

  /** Returns true when account has reached AUTH_MAX_FAILED_LOGIN_ATTEMPTS inside the lockout window. */
  async isLocked(normalizedEmail: string): Promise<boolean> {
    const client = await this.redisClient.getClient();
    if (!client) {
      return false;
    }
    const count = Number((await client.get(this.buildKey(normalizedEmail))) ?? '0');
    return count >= this.appConfig.get('AUTH_MAX_FAILED_LOGIN_ATTEMPTS');
  }

  /** Records a failed login attempt and returns whether the lockout threshold was just reached. */
  async recordFailure(normalizedEmail: string): Promise<boolean> {
    const client = await this.redisClient.getClient();
    if (!client) {
      return false;
    }
    const key = this.buildKey(normalizedEmail);
    const count = await client.incr(key);
    if (count === 1) {
      await client.expire(key, this.appConfig.get('AUTH_LOCKOUT_DURATION_SECONDS'));
    }
    return count === this.appConfig.get('AUTH_MAX_FAILED_LOGIN_ATTEMPTS');
  }

  /** Clears failed attempt counter after a successful authentication. */
  async reset(normalizedEmail: string): Promise<void> {
    const client = await this.redisClient.getClient();
    if (!client) {
      return;
    }
    await client.del(this.buildKey(normalizedEmail));
  }

  private buildKey(normalizedEmail: string): string {
    return `auth:lockout:${computePayloadHash(normalizedEmail)}`;
  }
}
