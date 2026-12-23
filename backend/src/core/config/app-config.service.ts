// RESPONSIBILITY: Provides strongly typed ConfigService access so services never touch raw process.env (Rule 13).
// FLOW: NestJS ConfigModule -> AppConfigService -> Core/Infrastructure/Feature consumers.

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { AppEnv } from '@/core/config/env.schema';

/**
 * Centralized typed configuration accessor wrapping NestJS ConfigService.
 * AI Notes: Always inject AppConfigService instead of reading process.env directly (Rule 13).
 */
@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService<AppEnv, true>) {}

  /**
   * Retrieves a validated environment value with exact compile-time typing.
   *
   * @param key - Validated key from AppEnv / .env.example.
   * @returns Strongly typed value guaranteed to exist after startup Zod validation.
   */
  get<K extends keyof AppEnv>(key: K): AppEnv[K] {
    return this.configService.get(key, { infer: true });
  }

  /**
   * Returns true strictly when NODE_ENV equals 'production'.
   */
  isProduction(): boolean {
    return this.get('NODE_ENV') === 'production';
  }

  /**
   * Returns true only when AUTH_DEMO_MODE is enabled outside production.
   */
  isDemoAuthEnabled(): boolean {
    return !this.isProduction() && this.get('AUTH_DEMO_MODE');
  }
}
