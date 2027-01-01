// RESPONSIBILITY: Transactional TENANT_DB writes for referrals, audit_logs, and events_outbox (Rules 8A.1, 30, 41, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (pessimistic write lock + conditional claim update).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { REFERRAL_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-constants/manager-referrals-rewards.constants';
import {
  ReferralEntity,
  ReferralRewardStatus,
  ReferralStatus,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';

import type { ReferralAuditEventInput } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning all direct TENANT_DB.referrals mutations strictly inside caller UnitOfWork TX. */
@Injectable()
export class ManagerReferralsRewardsWriteRepository {
  /** Acquires a pessimistic write lock on an active referral strictly scoped to (gymId, branchId, id). */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<ReferralEntity | null> {
    return manager.getRepository(ReferralEntity).findOne({
      where: { id, gymId, branchId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts a new referral record inside the active transaction and returns its UUID. */
  async insertReferral(
    manager: EntityManager,
    values: QueryDeepPartialEntity<ReferralEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(ReferralEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Atomically transitions a JOINED + PENDING reward referral to CLAIMED (guards concurrent double-claim). */
  async claimRewardConditionally(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    claimedById: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "referrals"
       SET "reward_status" = $4::referrals_reward_status_enum,
           "claimed_at" = now(),
           "claimed_by_id" = $5::uuid,
           "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND "branch_id" = $2::uuid
         AND "id" = $3::uuid
         AND "status" = $6::referrals_status_enum
         AND "reward_status" = $7::referrals_reward_status_enum
         AND "deleted_at" IS NULL
       RETURNING "id"`,
      [
        gymId,
        branchId,
        id,
        ReferralRewardStatus.CLAIMED,
        claimedById,
        ReferralStatus.JOINED,
        ReferralRewardStatus.PENDING,
      ],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Atomically appends a durable outbox event + redacted audit_logs entry inside the active TX (Rules 8A.1, 30). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: ReferralAuditEventInput,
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
      entityType: REFERRAL_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
