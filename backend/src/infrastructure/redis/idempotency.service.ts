// RESPONSIBILITY: Enforces durable PostgreSQL + Redis SETNX retry-safe idempotency for mutating endpoints (Rule 103).
// FLOW: Mutation request -> verify UUIDv4 header -> acquire lock -> lookup/insert idempotency_keys -> replay or execute & persist.

import { BadRequestException, ConflictException, HttpStatus, Injectable } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { IdempotencyKeyEntity, IdempotencyKeyStatus } from '@/core/entities/idempotency-key.entity';
import { computePayloadHash, isUuidV4 } from '@/core/utils/uuid.utils';

import { RedisDistributedLockService } from '@/infrastructure/redis/redis-distributed-lock.service';

import type { DataSource, Repository } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const DEFAULT_LOCK_TTL_MS = 15_000;
const DEFAULT_KEY_EXPIRY_HOURS = 24;

/** Inputs uniquely scoping a durable idempotency record (Rule 103). */
export interface IdempotencyExecutionInput {
  readonly dataSource: DataSource;
  readonly actorId: string;
  readonly tenantScope: string;
  readonly endpoint: string;
  readonly idempotencyKey: string | undefined;
  readonly payload: unknown;
}

/** Outcome returned to controllers/interceptors distinguishing fresh runs vs cached replays. */
export interface IdempotencyResult<T extends Record<string, unknown>> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: T;
}

/**
 * Durable retry-safe idempotency coordinator backed by PostgreSQL `idempotency_keys` + Redis SETNX lock.
 * Guarantees: missing/invalid UUIDv4 -> 400, payload mismatch -> 409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH,
 * exact retry -> replays original response (caller sets `X-Cache: IDEMPOTENCY_HIT`).
 */
@Injectable()
export class IdempotencyService {
  constructor(private readonly distributedLock: RedisDistributedLockService) {}

  /**
   * Executes a mutating action strictly once for a unique (actorId, tenantScope, endpoint, idempotencyKey).
   */
  async executeOnce<T extends Record<string, unknown>>(
    input: IdempotencyExecutionInput,
    action: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<IdempotencyResult<T>> {
    const key = this.validateKey(input.idempotencyKey);
    const requestHash = computePayloadHash(input.payload);
    const lockKey = `lock:idempotency:${input.actorId}:${input.tenantScope}:${input.endpoint}:${key}`;
    const lock = await this.distributedLock.acquire(lockKey, DEFAULT_LOCK_TTL_MS);

    if (!lock) {
      throw new ConflictException({
        message: 'A request with this Idempotency-Key is currently in progress.',
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: CORE_ERROR_CODES.IDEMPOTENCY_IN_PROGRESS,
        statusCode: HttpStatus.CONFLICT,
      });
    }

    try {
      const repo = input.dataSource.getRepository(IdempotencyKeyEntity);
      const existing = await this.findExisting(repo, input, key);
      if (existing) {
        return this.resolveExisting<T>(existing, requestHash);
      }

      const record = repo.create({
        actorId: input.actorId,
        tenantScope: input.tenantScope,
        endpoint: input.endpoint,
        idempotencyKey: key,
        requestHash,
        status: IdempotencyKeyStatus.IN_PROGRESS,
        expiresAt: new Date(Date.now() + DEFAULT_KEY_EXPIRY_HOURS * 3_600_000),
      });
      const insertPayload: QueryDeepPartialEntity<IdempotencyKeyEntity> = {
        actorId: record.actorId,
        tenantScope: record.tenantScope,
        endpoint: record.endpoint,
        idempotencyKey: record.idempotencyKey,
        requestHash: record.requestHash,
        status: record.status,
        expiresAt: record.expiresAt,
      };
      let insertedId: string;
      try {
        const inserted = await repo.insert(insertPayload);
        insertedId = String(inserted.identifiers[0]?.id ?? record.id);
      } catch (insertError) {
        if (this.isUniqueViolation(insertError)) {
          const raced = await this.findExisting(repo, input, key);
          if (raced) {
            return this.resolveExisting<T>(raced, requestHash);
          }
          throw new ConflictException({
            message: 'A request with this Idempotency-Key is currently in progress.',
            error: ERROR_CATEGORIES.CONFLICT,
            errorCode: CORE_ERROR_CODES.IDEMPOTENCY_IN_PROGRESS,
            statusCode: HttpStatus.CONFLICT,
          });
        }
        throw insertError;
      }

      try {
        const result = await action();
        const updatePayload: QueryDeepPartialEntity<IdempotencyKeyEntity> = {
          status: IdempotencyKeyStatus.COMPLETED,
          responseStatusCode: result.statusCode,
          responseBody: result.body as QueryDeepPartialEntity<Record<string, unknown>>,
        };
        await repo.update({ id: insertedId }, updatePayload);
        return { replayed: false, statusCode: result.statusCode, body: result.body };
      } catch (error) {
        await repo.delete({ id: insertedId, status: IdempotencyKeyStatus.IN_PROGRESS });
        throw error;
      }
    } finally {
      await this.distributedLock.release(lock);
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
      return false;
    }
    const candidate = error as { code?: unknown; driverError?: { code?: unknown } };
    return candidate.code === '23505' || candidate.driverError?.code === '23505';
  }

  private validateKey(rawKey: string | undefined): string {
    if (!rawKey || rawKey.trim().length === 0) {
      throw new BadRequestException({
        message: 'Idempotency-Key header is required for this mutation.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: CORE_ERROR_CODES.IDEMPOTENCY_KEY_REQUIRED,
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    const normalized = rawKey.trim();
    if (!isUuidV4(normalized)) {
      throw new BadRequestException({
        message: 'Idempotency-Key must be a valid UUIDv4 value.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: CORE_ERROR_CODES.IDEMPOTENCY_KEY_INVALID,
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    return normalized;
  }

  private async findExisting(
    repo: Repository<IdempotencyKeyEntity>,
    input: IdempotencyExecutionInput,
    key: string,
  ): Promise<IdempotencyKeyEntity | null> {
    return repo.findOne({
      where: {
        actorId: input.actorId,
        tenantScope: input.tenantScope,
        endpoint: input.endpoint,
        idempotencyKey: key,
      },
    });
  }

  private resolveExisting<T extends Record<string, unknown>>(
    existing: IdempotencyKeyEntity,
    requestHash: string,
  ): IdempotencyResult<T> {
    if (existing.requestHash !== requestHash) {
      throw new ConflictException({
        message: 'Idempotency-Key was already used with a different request payload.',
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: CORE_ERROR_CODES.IDEMPOTENCY_PAYLOAD_MISMATCH,
        statusCode: HttpStatus.CONFLICT,
      });
    }
    if (existing.status !== IdempotencyKeyStatus.COMPLETED || !existing.responseBody) {
      throw new ConflictException({
        message: 'A matching idempotent request is still executing.',
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: CORE_ERROR_CODES.IDEMPOTENCY_IN_PROGRESS,
        statusCode: HttpStatus.CONFLICT,
      });
    }
    return {
      replayed: true,
      statusCode: existing.responseStatusCode ?? HttpStatus.OK,
      body: existing.responseBody as T,
    };
  }
}
