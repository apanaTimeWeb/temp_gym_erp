// RESPONSIBILITY: Transactional write repository for creating, updating, and soft-deleting platform broadcasts (Rules 30, 50, 70).
// FLOW: OrchestratorService -> UnitOfWork -> SuperadminBroadcastsWriteRepository -> outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import {
  SUPERADMIN_BROADCASTS_EVENTS,
  SUPERADMIN_BROADCASTS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';
import {
  mapDbBroadcastStatusToWire,
  parseTargetGymIds,
  resolveBroadcastAudience,
  resolveScheduledAtForWrite,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-domain/superadmin-broadcasts-campaigns.domain';
import {
  SuperadminBroadcastConflictException,
  SuperadminBroadcastNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-exceptions/superadmin-broadcasts-campaigns.exceptions';
import {
  assertTargetGymsExist,
  fetchBroadcastWithCounts,
  recordBroadcastEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-audit.utils';

import type { SuperadminBroadcastCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-dto/superadmin-broadcasts-create.dto';
import type { SuperadminBroadcastUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-dto/superadmin-broadcasts-update.dto';
import type {
  BroadcastAuditMeta,
  RawBroadcastRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';
import type { EntityManager } from 'typeorm';

interface LockedBroadcastRow {
  id: string;
  title: string;
  body: string;
  channel: string;
  status: string;
  audience: string;
  target_gym_ids: unknown;
  scheduled_at: Date | string | null;
  sent_at: Date | string | null;
}

/** Write-side CQRS repository executing strictly inside an active TypeORM transaction. */
@Injectable()
export class SuperadminBroadcastsWriteRepository {
  /** Inserts a new broadcast campaign, validates target gyms, and records outbox + audit events. */
  async create(
    manager: EntityManager,
    dto: SuperadminBroadcastCreateDto,
    meta: BroadcastAuditMeta,
  ): Promise<RawBroadcastRow> {
    const targetGymIds = parseTargetGymIds(dto.targetGymIds);
    await assertTargetGymsExist(manager, targetGymIds);
    const scheduledAt = resolveScheduledAtForWrite(dto.status, dto.scheduledDate);
    const now = new Date();
    const sentAt = dto.status === 'SENT' ? now : null;
    const channel = dto.channel ?? SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_CHANNEL;
    const audience = dto.audience ?? SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_AUDIENCE;

    const raw: unknown = await manager.query(
      `INSERT INTO "platform_broadcasts" (
         "title", "body", "channel", "status", "audience",
         "target_gym_ids", "scheduled_at", "sent_at", "created_at", "updated_at"
       ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $9)
       RETURNING "id"`,
      [
        dto.title,
        dto.content,
        channel,
        dto.status,
        audience,
        JSON.stringify(targetGymIds),
        scheduledAt,
        sentAt,
        now,
      ],
    );
    const createdId = extractReturningRows<{ id: string }>(raw)[0]?.id;
    if (!createdId) {
      throw new SuperadminBroadcastConflictException('Failed to persist broadcast record.');
    }
    await recordBroadcastEventAndAudit(manager, {
      eventName: SUPERADMIN_BROADCASTS_EVENTS.CREATED,
      broadcastId: createdId,
      actorId: meta.actorId,
      correlationId: meta.correlationId,
      ipAddress: meta.ipAddress,
      occurredAt: now,
      payload: { status: dto.status, channel, audience, targetCount: targetGymIds.length },
    });
    const fullRow = await fetchBroadcastWithCounts(manager, createdId);
    if (!fullRow) throw new SuperadminBroadcastNotFoundException();
    return fullRow;
  }

  /** Locks and partially updates a broadcast campaign with schedule/target validation and audit trail. */
  async update(
    manager: EntityManager,
    broadcastId: string,
    dto: SuperadminBroadcastUpdateDto,
    meta: BroadcastAuditMeta,
  ): Promise<RawBroadcastRow> {
    const lockedRaw: unknown = await manager.query(
      `SELECT "id", "title", "body", "channel", "status", "audience",
              "target_gym_ids", "scheduled_at", "sent_at"
       FROM "platform_broadcasts"
       WHERE "id" = $1 AND "deleted_at" IS NULL
       FOR UPDATE`,
      [broadcastId],
    );
    const existing = extractReturningRows<LockedBroadcastRow>(lockedRaw)[0];
    if (!existing) throw new SuperadminBroadcastNotFoundException();

    const targetGymIds =
      dto.targetGymIds !== undefined
        ? parseTargetGymIds(dto.targetGymIds)
        : parseTargetGymIds(existing.target_gym_ids);
    if (dto.targetGymIds !== undefined) {
      await assertTargetGymsExist(manager, targetGymIds);
    }

    const nextWireStatus = dto.status ?? mapDbBroadcastStatusToWire(existing.status);
    const nextScheduledInput =
      dto.scheduledDate !== undefined
        ? dto.scheduledDate
        : existing.scheduled_at
          ? new Date(existing.scheduled_at).toISOString()
          : null;
    const nextScheduledAt = resolveScheduledAtForWrite(nextWireStatus, nextScheduledInput);
    const now = new Date();
    const nextSentAt =
      nextWireStatus === 'SENT' && !existing.sent_at
        ? now
        : existing.sent_at
          ? new Date(existing.sent_at)
          : null;
    const nextChannel = dto.channel ?? existing.channel;
    const nextAudience = resolveBroadcastAudience(dto.audience ?? existing.audience);
    const nextTitle = dto.title ?? existing.title;
    const nextBody = dto.content ?? existing.body;

    await manager.query(
      `UPDATE "platform_broadcasts"
       SET "title" = $2, "body" = $3, "channel" = $4, "status" = $5,
           "audience" = $6, "target_gym_ids" = $7::jsonb, "scheduled_at" = $8,
           "sent_at" = $9, "updated_at" = $10
       WHERE "id" = $1 AND "deleted_at" IS NULL`,
      [
        broadcastId,
        nextTitle,
        nextBody,
        nextChannel,
        dto.status ?? existing.status,
        nextAudience,
        JSON.stringify(targetGymIds),
        nextScheduledAt,
        nextSentAt,
        now,
      ],
    );
    await recordBroadcastEventAndAudit(manager, {
      eventName: SUPERADMIN_BROADCASTS_EVENTS.UPDATED,
      broadcastId,
      actorId: meta.actorId,
      correlationId: meta.correlationId,
      ipAddress: meta.ipAddress,
      occurredAt: now,
      payload: { status: dto.status ?? existing.status, targetCount: targetGymIds.length },
    });
    const fullRow = await fetchBroadcastWithCounts(manager, broadcastId);
    if (!fullRow) throw new SuperadminBroadcastNotFoundException();
    return fullRow;
  }

  /** Soft-deletes a non-deleted broadcast campaign atomically with outbox + audit records. */
  async softDelete(
    manager: EntityManager,
    broadcastId: string,
    meta: BroadcastAuditMeta,
  ): Promise<void> {
    const now = new Date();
    const raw: unknown = await manager.query(
      `UPDATE "platform_broadcasts"
       SET "deleted_at" = $2, "updated_at" = $2
       WHERE "id" = $1 AND "deleted_at" IS NULL
       RETURNING "id"`,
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
