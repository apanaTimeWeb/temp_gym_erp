// RESPONSIBILITY: Transactional write repository for creating, updating, and soft-deleting platform broadcasts (Rules 30, 50, 70, 75, 80).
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
  SuperadminBroadcastInvalidPayloadException,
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
  /**
   * Inserts a new broadcast campaign, validates target gyms, and records outbox + audit events.
   * @param manager - Active transactional EntityManager.
   * @param dto - Validated create payload.
   * @param meta - Request-scoped audit attribution bundle.
   * @returns Joined broadcast row including aggregated counts.
   * @throws SuperadminBroadcastNotFoundException if any target gym UUID does not exist.
   * @throws SuperadminBroadcastInvalidPayloadException if SCHEDULED lacks a valid scheduledDate.
   */
  async create(
    manager: EntityManager,
    dto: SuperadminBroadcastCreateDto,
    meta: BroadcastAuditMeta,
  ): Promise<RawBroadcastRow> {
    const targetGymIds = parseTargetGymIds(dto.targetGymIds);
    await assertTargetGymsExist(manager, targetGymIds);
    if (dto.status === 'SENT') {
      throw new SuperadminBroadcastInvalidPayloadException(
        'Broadcasts must be created as DRAFT or SCHEDULED; direct SENT status is not permitted.',
      );
    }
    const scheduledAt = resolveScheduledAtForWrite(dto.status, dto.scheduledDate);
    const now = new Date();
    const channel = dto.channel ?? SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_CHANNEL;
    const audience = dto.audience ?? SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_AUDIENCE;
    const raw: unknown = await manager.query(
      `INSERT INTO "platform_broadcasts" (
         "title", "body", "channel", "status", "audience",
         "target_gym_ids", "scheduled_at", "sent_at", "created_at", "updated_at"
       ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $9) RETURNING "id"`,
      [
        dto.title,
        dto.content,
        channel,
        dto.status,
        audience,
        JSON.stringify(targetGymIds),
        scheduledAt,
        null,
        now,
      ],
    );
    const createdId = extractReturningRows<{ id: string }>(raw)[0]?.id;
    if (!createdId)
      throw new SuperadminBroadcastConflictException('Failed to persist broadcast record.');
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

  /**
   * Locks and partially updates a broadcast campaign with schedule/target validation and audit trail.
   * @param manager - Active transactional EntityManager.
   * @param broadcastId - UUID of the broadcast to update.
   * @param dto - Validated partial update payload.
   * @param meta - Request-scoped audit attribution bundle.
   * @returns Updated joined broadcast row.
   * @throws SuperadminBroadcastNotFoundException if broadcast or any target gym UUID is missing.
   */
  async update(
    manager: EntityManager,
    broadcastId: string,
    dto: SuperadminBroadcastUpdateDto,
    meta: BroadcastAuditMeta,
  ): Promise<RawBroadcastRow> {
    const hasAnyField =
      dto.title !== undefined ||
      dto.content !== undefined ||
      dto.targetGymIds !== undefined ||
      dto.status !== undefined ||
      dto.scheduledDate !== undefined ||
      dto.channel !== undefined ||
      dto.audience !== undefined;
    if (!hasAnyField) {
      throw new SuperadminBroadcastInvalidPayloadException(
        'At least one field must be provided to update a broadcast.',
      );
    }

    const lockedRaw: unknown = await manager.query(
      `SELECT "id", "title", "body", "channel", "status", "audience",
              "target_gym_ids", "scheduled_at", "sent_at"
       FROM "platform_broadcasts" WHERE "id" = $1 AND "deleted_at" IS NULL FOR UPDATE`,
      [broadcastId],
    );
    const existing = extractReturningRows<LockedBroadcastRow>(lockedRaw)[0];
    if (!existing) throw new SuperadminBroadcastNotFoundException();

    const existingTargetGymIds = parseTargetGymIds(existing.target_gym_ids);
    const targetGymIds =
      dto.targetGymIds !== undefined ? parseTargetGymIds(dto.targetGymIds) : existingTargetGymIds;
    if (dto.targetGymIds !== undefined) await assertTargetGymsExist(manager, targetGymIds);

    const existingWire = mapDbBroadcastStatusToWire(existing.status);
    const nextWire = dto.status ?? existingWire;
    if (nextWire === 'SENT' && existing.status !== 'SENT') {
      throw new SuperadminBroadcastInvalidPayloadException(
        'Broadcasts cannot be marked SENT directly without completing delivery.',
      );
    }
    const existingScheduledDate = existing.scheduled_at ? new Date(existing.scheduled_at) : null;
    const shouldValidateSchedule =
      dto.scheduledDate !== undefined || (nextWire === 'SCHEDULED' && existingWire !== 'SCHEDULED');
    const nextScheduledAt = shouldValidateSchedule
      ? resolveScheduledAtForWrite(
          nextWire,
          dto.scheduledDate !== undefined ? dto.scheduledDate : existingScheduledDate?.toISOString() ?? null,
        )
      : existingScheduledDate;

    const nextTitle = dto.title ?? existing.title;
    const nextBody = dto.content ?? existing.body;
    const nextChannel = dto.channel ?? existing.channel;
    const nextStatus = dto.status ?? existing.status;
    const nextAudience = resolveBroadcastAudience(dto.audience ?? existing.audience);
    const existingAudience = resolveBroadcastAudience(existing.audience);

    const targetsEqual =
      targetGymIds.length === existingTargetGymIds.length &&
      targetGymIds.every((id, idx) => id === existingTargetGymIds[idx]);
    const scheduleEqual =
      (nextScheduledAt?.getTime() ?? null) === (existingScheduledDate?.getTime() ?? null);
    const isNoOp =
      nextTitle === existing.title &&
      nextBody === existing.body &&
      nextChannel === existing.channel &&
      nextStatus === existing.status &&
      nextAudience === existingAudience &&
      targetsEqual &&
      scheduleEqual;
    if (isNoOp) {
      const unchangedRow = await fetchBroadcastWithCounts(manager, broadcastId);
      if (!unchangedRow) throw new SuperadminBroadcastNotFoundException();
      return unchangedRow;
    }

    const now = new Date();
    const sentAt =
      nextWire === 'SENT' && !existing.sent_at
        ? now
        : existing.sent_at
          ? new Date(existing.sent_at)
          : null;
    await manager.query(
      `UPDATE "platform_broadcasts"
       SET "title" = $2, "body" = $3, "channel" = $4, "status" = $5, "audience" = $6,
           "target_gym_ids" = $7::jsonb, "scheduled_at" = $8, "sent_at" = $9, "updated_at" = $10
       WHERE "id" = $1 AND "deleted_at" IS NULL`,
      [
        broadcastId,
        nextTitle,
        nextBody,
        nextChannel,
        nextStatus,
        nextAudience,
        JSON.stringify(targetGymIds),
        nextScheduledAt,
        sentAt,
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
      payload: { status: nextStatus, targetCount: targetGymIds.length },
    });
    const fullRow = await fetchBroadcastWithCounts(manager, broadcastId);
    if (!fullRow) throw new SuperadminBroadcastNotFoundException();
    return fullRow;
  }
}
