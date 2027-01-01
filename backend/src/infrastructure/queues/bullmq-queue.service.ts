// RESPONSIBILITY: Provisions Redis-backed BullMQ queues paired with mandatory Dead Letter Queues (Rules 23, 42, 61).
// FLOW: Async HTTP trigger (202 Accepted) -> enqueue() -> BullMQ worker -> exhausted jobs routed to {name}-dlq.

import { readFileSync } from 'node:fs';

import {
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';

import { Queue } from 'bullmq';

import { AppConfigService } from '@/core/config/app-config.service';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { RedisConfig } from '@/infrastructure/config/redis.config';

import type { ConnectionOptions, JobsOptions } from 'bullmq';

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BACKOFF_MS = 2_000;

/**
 * Centralized BullMQ queue factory ensuring every queue has retry backoff and a companion DLQ (Rule 61).
 * Note: BullMQ forbids ioredis keyPrefix and expects queue-level `prefix` plus `maxRetriesPerRequest: null`.
 */
@Injectable()
export class BullmqQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(BullmqQueueService.name);
  private readonly queues = new Map<string, Queue>();

  constructor(
    private readonly redisConfig: RedisConfig,
    private readonly appConfig: AppConfigService,
  ) {}

  /**
   * Returns (or lazily instantiates) a BullMQ queue and its companion Dead Letter Queue (`{name}-dlq`).
   */
  getQueue(name: string): Queue {
    if (!this.redisConfig.isEnabled()) {
      throw new ServiceUnavailableException({
        message: 'Background job queue infrastructure is unavailable.',
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: CORE_ERROR_CODES.INFRA_REDIS_UNAVAILABLE,
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }

    const existing = this.queues.get(name);
    if (existing) {
      return existing;
    }

    const connection = this.buildConnectionOptions();
    const prefix = this.appConfig.get('REDIS_KEY_PREFIX');
    const queue = new Queue(name, {
      connection,
      prefix,
      defaultJobOptions: {
        attempts: DEFAULT_MAX_ATTEMPTS,
        backoff: { type: 'exponential', delay: DEFAULT_BACKOFF_MS },
        removeOnComplete: { count: 1_000 },
        removeOnFail: false,
      },
    });
    this.queues.set(name, queue);

    // Ensure companion DLQ exists for manual inspection & retry (Rule 61).
    const dlqName = `${name}-dlq`;
    if (!this.queues.has(dlqName)) {
      this.queues.set(dlqName, new Queue(dlqName, { connection, prefix }));
    }

    return queue;
  }

  /**
   * Parses REDIS_URL into BullMQ-compatible ConnectionOptions without keyPrefix.
   */
  private buildConnectionOptions(): ConnectionOptions {
    const parsed = new URL(this.redisConfig.getUrl());
    const caPath = this.appConfig.get('REDIS_TLS_CA_CERT_PATH');
    const usesTls = parsed.protocol === 'rediss:';

    return {
      host: parsed.hostname,
      port: parsed.port ? Number(parsed.port) : 6379,
      ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
      ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      ...(usesTls
        ? {
            tls: caPath
              ? { ca: readFileSync(caPath), rejectUnauthorized: true }
              : { rejectUnauthorized: true },
          }
        : {}),
    };
  }

  /**
   * Moves an exhausted failed job payload into the queue's dedicated DLQ (Rule 61).
   */
  async moveToDlq(
    queueName: string,
    jobName: string,
    data: unknown,
    reason: string,
  ): Promise<void> {
    const dlq = this.getQueue(`${queueName}-dlq`);
    await dlq.add(jobName, {
      originalQueue: queueName,
      failedAt: new Date().toISOString(),
      reason,
      data,
    });
    this.logger.warn(`Job moved to DLQ queue=${queueName}-dlq job=${jobName}`);
  }

  /**
   * Enqueues an idempotent background job keyed by explicit jobId.
   */
  async enqueue(
    queueName: string,
    jobName: string,
    data: unknown,
    options: JobsOptions = {},
  ): Promise<string> {
    const queue = this.getQueue(queueName);
    const job = await queue.add(jobName, data, options);
    return job.id ?? '';
  }

  /**
   * Closes all active BullMQ queue handles gracefully on SIGINT/SIGTERM (Rule 25).
   */
  async onModuleDestroy(): Promise<void> {
    for (const [name, queue] of this.queues.entries()) {
      await queue.close();
      this.logger.log(`Closed BullMQ queue name=${name}`);
    }
    this.queues.clear();
  }
}
