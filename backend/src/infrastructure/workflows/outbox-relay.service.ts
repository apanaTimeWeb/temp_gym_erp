// RESPONSIBILITY: Relays committed events_outbox rows to Redis Streams and marks PUBLISHED only after ack (Rule 8A.1).
// FLOW: Cron/worker poll -> fetch PENDING rows -> XADD via RedisStreamPublisherService -> update status=PUBLISHED.

import { Injectable, Logger } from '@nestjs/common';

import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';

import { RedisStreamPublisherService } from '@/infrastructure/redis/redis-stream-publisher.service';

import type { DataSource } from 'typeorm';

const DEFAULT_BATCH_SIZE = 50;
const MAX_RELAY_ATTEMPTS = 10;

/** Summary returned by a single outbox relay pass for observability & metrics. */
export interface OutboxRelaySummary {
  readonly scanned: number;
  readonly published: number;
  readonly failed: number;
}

/**
 * Transactional Outbox relay worker eliminating DB/event dual-write loss (Rule 8 Edge Case A.1).
 * Marks rows PUBLISHED strictly AFTER Redis Streams XADD returns an acknowledgement ID.
 */
@Injectable()
export class OutboxRelayService {
  private readonly logger = new Logger(OutboxRelayService.name);

  constructor(private readonly streamPublisher: RedisStreamPublisherService) {}

  /**
   * Processes a bounded batch of PENDING outbox records from the target database (MASTER_DB or one TENANT_DB).
   *
   * @param dataSource - Single target database DataSource owning events_outbox.
   * @param batchSize - Maximum rows relayed in this pass (default 50).
   */
  async relayPendingEvents(
    dataSource: DataSource,
    batchSize: number = DEFAULT_BATCH_SIZE,
  ): Promise<OutboxRelaySummary> {
    // BUG-0268: Pause cleanly when Redis is disabled (non-prod degraded mode) so valid PENDING rows never poison to FAILED.
    if (!this.streamPublisher.isEnabled()) {
      this.logger.debug('Outbox relay paused: Redis Streams disabled.');
      return { scanned: 0, published: 0, failed: 0 };
    }

    const safeBatchSize = Number.isFinite(batchSize)
      ? Math.max(1, Math.min(200, Math.trunc(batchSize)))
      : DEFAULT_BATCH_SIZE;

    const repo = dataSource.getRepository(EventsOutboxEntity);
    const pending = await repo.find({
      where: { status: OutboxEventStatus.PENDING },
      order: { createdAt: 'ASC' },
      take: safeBatchSize,
    });

    let published = 0;
    let failed = 0;

    for (const row of pending) {
      const domainPrefix = row.eventName.split('.')[0]?.toLowerCase() ?? 'platform';
      try {
        await this.streamPublisher.publish(`${domainPrefix}-events`, {
          eventId: row.eventId,
          eventName: row.eventName,
          eventVersion: row.eventVersion,
          tenantScope: {
            ...(row.gymId ? { gymId: row.gymId } : {}),
            ...(row.branchId ? { branchId: row.branchId } : {}),
          },
          aggregateId: row.aggregateId,
          occurredAt: row.occurredAt.toISOString(),
          correlationId: row.correlationId,
          payload: row.payload,
        });

        // BUG-0318: Conditional status CAS + atomic attempts increment prevents concurrent workers from clobbering state.
        const res = await repo.update(
          { id: row.id, status: OutboxEventStatus.PENDING },
          {
            status: OutboxEventStatus.PUBLISHED,
            attempts: () => 'attempts + 1',
            publishedAt: new Date(),
            lastError: null,
          },
        );
        if ((res.affected ?? 0) > 0) {
          published += 1;
        }
      } catch (error) {
        const nextAttempts = row.attempts + 1;
        const message = error instanceof Error ? error.message.slice(0, 500) : 'Relay failed';
        // Compute terminal FAILED transition atomically in SQL to avoid stale in-memory row.attempts races.
        const res = await repo.update(
          { id: row.id, status: OutboxEventStatus.PENDING },
          {
            status: () =>
              `CASE WHEN attempts + 1 >= ${MAX_RELAY_ATTEMPTS} THEN '${OutboxEventStatus.FAILED}' ELSE '${OutboxEventStatus.PENDING}' END`,
            attempts: () => 'attempts + 1',
            lastError: message,
          },
        );
        if ((res.affected ?? 0) > 0) {
          failed += 1;
        }
        this.logger.warn(`Outbox relay failed eventId=${row.eventId} attempt=${nextAttempts}`);
      }
    }

    return { scanned: pending.length, published, failed };
  }
}
