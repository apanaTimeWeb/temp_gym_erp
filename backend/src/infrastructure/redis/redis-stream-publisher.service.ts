// RESPONSIBILITY: Publishes durable 8-field domain events to Redis Streams via XADD (Rules 0G-C, 8A.1, 50).
// FLOW: OutboxRelayService -> RedisStreamPublisherService.publish() -> Redis Streams XADD -> acknowledgement.

import { HttpStatus, Injectable, ServiceUnavailableException } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { isValidEventName } from '@/core/event-registry.constants';

import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import type { DomainEventEnvelope } from '@/core/types/domain-event.types';

/**
 * Durable domain-event transport backed strictly by Redis Streams (NEVER Pub/Sub — Rule 0G-C).
 * Validates 3-part DOMAIN.ENTITY.ACTION names (Rule 50) prior to emitting XADD entries.
 */
@Injectable()
export class RedisStreamPublisherService {
  constructor(private readonly redisClient: RedisClientService) {}

  /** Exposes whether Redis Streams transport is enabled (lets OutboxRelay skip cleanly when disabled — BUG-0268). */
  isEnabled(): boolean {
    return this.redisClient.isEnabled();
  }

  /**
   * Appends a validated 8-field DomainEventEnvelope to the target Redis Stream.
   *
   * @param streamName - Stream key derived from domain (e.g. "auth-events", "public-events").
   * @param envelope - Canonical 8-field event envelope (Rule 8 Edge Case A.1).
   * @returns Redis Stream entry ID returned upon broker acknowledgement.
   * @throws Error if eventName violates DOMAIN.ENTITY.ACTION (Rule 50).
   * @throws ServiceUnavailableException when Redis Streams is unavailable.
   */
  async publish<TPayload extends Record<string, unknown>>(
    streamName: string,
    envelope: DomainEventEnvelope<TPayload>,
  ): Promise<string> {
    if (!isValidEventName(envelope.eventName)) {
      throw new Error(`Invalid domain event name rejected (Rule 50): ${envelope.eventName}`);
    }

    const client = await this.redisClient.getClient();
    if (!client) {
      throw new ServiceUnavailableException({
        message: 'Durable event stream transport is unavailable.',
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: CORE_ERROR_CODES.INFRA_REDIS_UNAVAILABLE,
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }

    const entryId = await client.xadd(
      `stream:${streamName}`,
      '*',
      'eventId',
      envelope.eventId,
      'eventName',
      envelope.eventName,
      'eventVersion',
      String(envelope.eventVersion),
      'tenantScope',
      JSON.stringify(envelope.tenantScope),
      'aggregateId',
      envelope.aggregateId,
      'occurredAt',
      envelope.occurredAt,
      'correlationId',
      envelope.correlationId,
      'payload',
      JSON.stringify(envelope.payload),
    );

    if (!entryId) {
      throw new ServiceUnavailableException({
        message: 'Redis Streams did not acknowledge event publication.',
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: CORE_ERROR_CODES.INFRA_REDIS_UNAVAILABLE,
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }

    return entryId;
  }
}
