// RESPONSIBILITY: Enforces centralized Redis sliding-window API rate limits using RATE_LIMIT_TIERS (Rules 0G-C, 20, 44).
// FLOW: Incoming request -> JwtAuthGuard -> RolesGuard -> RedisRateLimitGuard -> allow or HTTP 429.

import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { RATE_LIMIT_TIERS, type RateLimitTierConfig } from '@/core/config/rate-limit.config';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { RATE_LIMIT_TIER_METADATA_KEY } from '@/core/decorators/rate-limit-tier.decorator';
import { IS_PUBLIC_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import type { Request } from 'express';

/**
 * Redis-backed fixed/sliding-window rate-limit guard keyed by actor+tenant (authenticated) or IP (public).
 * Dev fail-safe noop runs strictly when REDIS_ENABLED=false outside production (Rule 0G-C).
 */
@Injectable()
export class RedisRateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly redisClient: RedisClientService,
  ) {}

  /**
   * Evaluates request rate against the route's @RateLimitTier() metadata or safe default tier.
   *
   * @throws HttpException (429 Too Many Requests) when the window budget is exceeded.
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = await this.redisClient.getClient();
    if (!client) {
      return true;
    }

    const tier = this.resolveTier(context);
    const req = context.switchToHttp().getRequest<Request>();
    const ctx = getCurrentRequestContext();
    const subject = ctx?.actor
      ? `user:${ctx.actor.userId}:${ctx.tenantScope?.gymId ?? 'master'}`
      : `ip:${req.ip ?? 'unknown'}`;

    const bucket = Math.floor(Date.now() / (tier.windowSeconds * 1000));
    const key = `ratelimit:${tier.id}:${subject}:${bucket}`;

    const count = await client.incr(key);
    if (count === 1) {
      await client.expire(key, tier.windowSeconds + 1);
    }

    if (count > tier.maxRequests) {
      throw new HttpException(
        {
          message: 'Too many requests. Please slow down and try again shortly.',
          error: ERROR_CATEGORIES.TOO_MANY_REQUESTS,
          errorCode: CORE_ERROR_CODES.SYSTEM_RATE_LIMITED,
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private resolveTier(context: ExecutionContext): RateLimitTierConfig {
    const explicit = this.reflector.getAllAndOverride<RateLimitTierConfig | undefined>(
      RATE_LIMIT_TIER_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (explicit) {
      return explicit;
    }

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_METADATA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return RATE_LIMIT_TIERS.PUBLIC_FORM;
    }

    const req = context.switchToHttp().getRequest<Request>();
    return req.method === 'GET'
      ? RATE_LIMIT_TIERS.AUTHENTICATED_READ
      : RATE_LIMIT_TIERS.AUTHENTICATED_WRITE;
  }
}
