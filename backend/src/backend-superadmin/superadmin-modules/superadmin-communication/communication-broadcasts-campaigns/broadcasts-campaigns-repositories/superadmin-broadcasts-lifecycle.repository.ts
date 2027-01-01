// RESPONSIBILITY: Transactional lifecycle repository handling soft-deletion of platform broadcasts (Rules 29, 30, 50, 75, 80).
// FLOW: OrchestratorService -> UnitOfWork -> SuperadminBroadcastsLifecycleRepository -> outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { SUPERADMIN_BROADCASTS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';
import { SuperadminBroadcastNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-exceptions/superadmin-broadcasts-campaigns.exceptions';
import { recordBroadcastEventAndAudit } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-audit.utils';

import type { BroadcastAuditMeta } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';
import type { EntityManager } from 'typeorm';

/** Lifecycle mutation repository separated from create/update to stay cleanly under Rule 75 caps. */
@Injectable()
export class SuperadminBroadcastsLifecycleRepository {
  /**
   * Soft-deletes a non-deleted broadcast campaign atomically with outbox + audit records.
   * @param manager - Active transactional EntityManager.
   * @param broadcastId - UUID of the broadcast to soft-delete.
   * @param meta - Request-scoped audit attribution bundle.
   * @throws SuperadminBroadcastNotFoundException if broadcast does not exist or is already deleted.
   */
  async softDelete(
    manager: EntityManager,
    broadcastId: string,
    meta: BroadcastAuditMeta,
  ): Promise<void> {
    const now = new Date();
    const raw: unknown = await manager.query(
      `UPDATE "platform_broadcasts" SET "deleted_at" = $2, "updated_at" = $2 WHERE "id" = $1 AND "deleted_at" IS NULL RETURNING "id"`,
      [broadcastId, now],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) {
      throw new SuperadminBroadcastNotFoundException();
    }
    await recordBroadcastEventAndAudit(manager, {
      eventName: SUPERADMIN_BROADCASTS_EVENTS.DELETED,
      broadcastId,
      actorId: meta.actorId,
      correlationId: meta.correlationId,
      ipAddress: meta.ipAddress,
      occurredAt: now,
      payload: { deleted: true },
    });
  }
}
