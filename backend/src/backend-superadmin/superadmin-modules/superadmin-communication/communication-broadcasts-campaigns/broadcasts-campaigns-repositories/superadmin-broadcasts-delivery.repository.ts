// RESPONSIBILITY: Transactional repository queueing per-gym broadcast deliveries honestly as PENDING + outbox (Rules 30, 50, 113).
// FLOW: OrchestratorService -> UnitOfWork -> SuperadminBroadcastsDeliveryRepository -> platform_broadcast_deliveries + events_outbox.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import {
  SUPERADMIN_BROADCASTS_ERROR_CODES,
  SUPERADMIN_BROADCASTS_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';
import { parseTargetGymIds } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-domain/superadmin-broadcasts-campaigns.domain';
import {
  SuperadminBroadcastInvalidPayloadException,
  SuperadminBroadcastNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-exceptions/superadmin-broadcasts-campaigns.exceptions';
import {
  fetchBroadcastWithCounts,
  recordBroadcastEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-audit.utils';

import type {
  BroadcastAuditMeta,
  RawBroadcastDeliveryRow,
  RawBroadcastRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';
import type { EntityManager } from 'typeorm';

interface LockedBroadcastTargetRow {
  id: string;
  target_gym_ids: unknown;
  channel: string;
}

/** Handles idempotent recipient delivery queueing without falsely marking messages delivered. */
@Injectable()
export class SuperadminBroadcastsDeliveryRepository {
  /** Enqueues a PENDING delivery row for one eligible tenant and emits DELIVERY_REQUESTED outbox event. */
  async queueDelivery(
    manager: EntityManager,
    broadcastId: string,
    recipientId: string,
    meta: BroadcastAuditMeta,
  ): Promise<{
    broadcast: RawBroadcastRow;
    delivery: RawBroadcastDeliveryRow;
    alreadyQueued: boolean;
  }> {
    const bcRaw: unknown = await manager.query(
      `SELECT "id", "target_gym_ids", "channel"
       FROM "platform_broadcasts"
       WHERE "id" = $1 AND "deleted_at" IS NULL
       FOR UPDATE`,
      [broadcastId],
    );
    const broadcastLock = extractReturningRows<LockedBroadcastTargetRow>(bcRaw)[0];
    if (!broadcastLock) throw new SuperadminBroadcastNotFoundException();

    const targetIds = parseTargetGymIds(broadcastLock.target_gym_ids);
    if (targetIds.length > 0 && !targetIds.includes(recipientId)) {
      throw new SuperadminBroadcastInvalidPayloadException(
        'Recipient is not part of this broadcast audience.',
        SUPERADMIN_BROADCASTS_ERROR_CODES.RECIPIENT_NOT_TARGETED,
      );
    }

    const gymRaw: unknown = await manager.query(
      `SELECT "id" FROM "platform_gyms" WHERE "id" = $1 AND "deleted_at" IS NULL LIMIT 1`,
      [recipientId],
    );
    if (extractReturningRows<{ id: string }>(gymRaw).length === 0) {
      throw new SuperadminBroadcastNotFoundException(
        'Recipient gym not found.',
        SUPERADMIN_BROADCASTS_ERROR_CODES.TARGET_GYM_NOT_FOUND,
      );
    }

    const existingRaw: unknown = await manager.query(
      `SELECT "id", "broadcast_id", "gym_id", "delivery_status", "sent_at", "created_at"
       FROM "platform_broadcast_deliveries"
       WHERE "broadcast_id" = $1 AND "gym_id" = $2 AND "deleted_at" IS NULL
       LIMIT 1`,
      [broadcastId, recipientId],
    );
    const existing = extractReturningRows<RawBroadcastDeliveryRow>(existingRaw)[0];
    if (existing) {
      const fullBroadcast = await fetchBroadcastWithCounts(manager, broadcastId);
      if (!fullBroadcast) throw new SuperadminBroadcastNotFoundException();
      return { broadcast: fullBroadcast, delivery: existing, alreadyQueued: true };
    }

    const now = new Date();
    const insertedRaw: unknown = await manager.query(
      `INSERT INTO "platform_broadcast_deliveries" (
         "broadcast_id", "gym_id", "delivery_status", "sent_at", "error_summary", "created_at", "updated_at"
       ) VALUES ($1, $2, 'PENDING', NULL, NULL, $3, $3)
       ON CONFLICT ("broadcast_id", "gym_id") WHERE "deleted_at" IS NULL DO NOTHING
       RETURNING "id", "broadcast_id", "gym_id", "delivery_status", "sent_at", "created_at"`,
      [broadcastId, recipientId, now],
    );
    const inserted = extractReturningRows<RawBroadcastDeliveryRow>(insertedRaw)[0];
    if (!inserted) {
      const retryRaw: unknown = await manager.query(
        `SELECT "id", "broadcast_id", "gym_id", "delivery_status", "sent_at", "created_at"
         FROM "platform_broadcast_deliveries"
         WHERE "broadcast_id" = $1 AND "gym_id" = $2 AND "deleted_at" IS NULL
         LIMIT 1`,
        [broadcastId, recipientId],
      );
      const fallback = extractReturningRows<RawBroadcastDeliveryRow>(retryRaw)[0];
      if (!fallback) throw new SuperadminBroadcastNotFoundException();
      const fullBroadcast = await fetchBroadcastWithCounts(manager, broadcastId);
      if (!fullBroadcast) throw new SuperadminBroadcastNotFoundException();
      return { broadcast: fullBroadcast, delivery: fallback, alreadyQueued: true };
    }

    await recordBroadcastEventAndAudit(manager, {
      eventName: SUPERADMIN_BROADCASTS_EVENTS.DELIVERY_REQUESTED,
      broadcastId,
      actorId: meta.actorId,
      correlationId: meta.correlationId,
      ipAddress: meta.ipAddress,
      occurredAt: now,
      payload: {
        deliveryId: inserted.id,
        recipientId,
        channel: broadcastLock.channel,
        deliveryStatus: 'PENDING',
      },
    });
    const fullBroadcast = await fetchBroadcastWithCounts(manager, broadcastId);
    if (!fullBroadcast) throw new SuperadminBroadcastNotFoundException();
    return { broadcast: fullBroadcast, delivery: inserted, alreadyQueued: false };
  }
}
