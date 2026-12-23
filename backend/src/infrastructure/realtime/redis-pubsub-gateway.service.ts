// RESPONSIBILITY: Publishes transient real-time horizontal fan-out events over Redis Pub/Sub (Rules 0G-C, 104, 111).
// FLOW: DB-persisted notification/event committed -> RedisPubSubGatewayService.broadcast() -> WebSocket instances.

import { Injectable } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import type { ApiSuccess } from '@/core/types/api-response.types';

/**
 * Ephemeral horizontal WebSocket fan-out publisher backed by Redis Pub/Sub (Rule 0G-C & Rule 104).
 * CRITICAL (Rule 111): NEVER emit critical notifications here without persisting them in PostgreSQL first!
 * NEVER use Pub/Sub as a durable substitute for Redis Streams.
 */
@Injectable()
export class RedisPubSubGatewayService {
  constructor(private readonly redisClient: RedisClientService) {}

  /**
   * Broadcasts a strictly typed ApiSuccess-shaped real-time payload to a tenant/role Pub/Sub channel.
   *
   * @param channel - Target fan-out channel (e.g. "ws:notifications:{gymId}").
   * @param eventName - Event label matching documented WebSocket contract.
   * @param data - Typed payload matching consumer schema (zero secrets or sensitive lock-screen PII).
   * @param requestId - Optional correlation UUID linking originating action.
   */
  async broadcast<T>(
    channel: string,
    eventName: string,
    data: T,
    requestId?: string,
  ): Promise<void> {
    const client = await this.redisClient.getClient();
    if (!client) {
      return;
    }

    const envelope: ApiSuccess<{ event: string; payload: T }> = {
      success: true,
      message: eventName,
      data: { event: eventName, payload: data },
      requestId: requestId ?? generateUuidV4(),
    };

    await client.publish(channel, JSON.stringify(envelope));
  }
}
