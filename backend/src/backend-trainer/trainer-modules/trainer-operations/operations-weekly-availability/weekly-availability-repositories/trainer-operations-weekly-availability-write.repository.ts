// RESPONSIBILITY: Atomic TENANT_DB writes replacing trainer 7-day recurring availability with outbox & redacted audit (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> trainer_availability + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_AVAILABILITY_AUDIT_ENTITY } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';
import { TrainerAvailabilityStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-exceptions/trainer-operations-weekly-availability.exceptions';

import type { NormalizedAvailabilityWriteSlot } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository soft-replacing all 7 weekday availability rows atomically inside TX. */
@Injectable()
export class TrainerAvailabilityWriteRepository {
  /** Soft-deletes previous active weekday rows and inserts the verified 7-day set (Rule 29). */
  async replaceWeeklySlots(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    staffId: string,
    slots: NormalizedAvailabilityWriteSlot[],
  ): Promise<void> {
    // Serialize concurrent availability replacements for the same active trainer inside TX (prevents duplicate 14-row state & TOCTOU deactivation).
    const locked = (await manager.query(
      `SELECT "id" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL
       FOR UPDATE`,
      [gymId, staffId],
    )) as Array<{ id: string }>;
    if (locked.length === 0) {
      throw new TrainerAvailabilityStaffMissingException();
    }
    await manager.query(
      `UPDATE "trainer_availability"
       SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL`,
      [gymId, staffId],
    );
    for (const slot of slots) {
      await manager.query(
        `INSERT INTO "trainer_availability" (
           "gym_id", "branch_id", "staff_id", "day_of_week", "start_time", "end_time", "is_available"
         )
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::int, $5, $6, $7::boolean)`,
        [gymId, branchId, staffId, slot.dayOfWeek, slot.startTime, slot.endTime, slot.isAvailable],
      );
    }
  }

  /** Appends durable 8-field outbox event and redacted audit log entry inside active TX. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: {
      eventName: string;
      staffId: string;
      gymId: string;
      branchId: string;
      actorId: string;
      correlationId: string;
      payload: Record<string, unknown>;
    },
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.staffId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);
    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: UserRole.TRAINER,
      action: input.eventName,
      entityType: TRAINER_AVAILABILITY_AUDIT_ENTITY,
      entityId: input.staffId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
