// RESPONSIBILITY: Transactional TENANT_DB writes for inquiries, audit_logs, and events_outbox (Rules 8A.1, 30, 41, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (pessimistic write lock + named mutations).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { INQUIRY_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';
import {
  InquiryEntity,
  InquiryStatus,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';

import type { InquiryAuditEventInput } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning all direct inquiries mutations strictly inside caller UnitOfWork TX. */
@Injectable()
export class ManagerInquiriesPipelineWriteRepository {
  /** Acquires a pessimistic write lock on an inquiry strictly scoped to (gymId, branchId, id). */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<InquiryEntity | null> {
    return manager.getRepository(InquiryEntity).findOne({
      where: { id, gymId, branchId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts a new inquiry record inside the active transaction and returns its UUID. */
  async insertInquiry(
    manager: EntityManager,
    values: QueryDeepPartialEntity<InquiryEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(InquiryEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Updates mutable inquiry fields strictly scoped to (gymId, branchId, id). */
  async updateInquiryById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    patch: QueryDeepPartialEntity<InquiryEntity>,
  ): Promise<number> {
    const res = await manager
      .getRepository(InquiryEntity)
      .update({ id, gymId, branchId }, patch);
    return res.affected ?? 0;
  }

  /** Transitions an inquiry to CONVERTED and records the created member UUID atomically. */
  async markConvertedById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    memberId: string,
    planId: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "inquiries"
       SET "status" = $4::"inquiries_status_enum",
           "converted_member_id" = $5::uuid,
           "plan_id" = $6::uuid,
           "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, id, InquiryStatus.CONVERTED, memberId, planId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Soft-deletes an inquiry strictly scoped to (gymId, branchId, id) (Rule 29). */
  async softDeleteById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "inquiries"
       SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, id],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Atomically appends a durable outbox event + redacted audit_logs entry inside the active TX (Rules 8A.1, 30). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: InquiryAuditEventInput,
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.aggregateId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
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
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: INQUIRY_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
