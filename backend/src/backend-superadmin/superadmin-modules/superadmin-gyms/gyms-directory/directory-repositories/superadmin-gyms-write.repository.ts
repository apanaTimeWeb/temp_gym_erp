// RESPONSIBILITY: Executes atomic writes for platform_gyms, lifecycle events, audit logs, and outbox (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminGymsWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SuperadminGymMapper } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym.mapper';
import { PlatformGymLifecycleEventEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym-lifecycle-event.entity';
import { PlatformGymEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym.entity';

import type { SuperadminGymDomain } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-domain/superadmin-gym.domain';
import type { CreatePlatformGymPersistenceInput } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface AuditAndEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Intention-revealing write repository for MASTER_DB.platform_gyms (Rule 99). */
@Injectable()
export class SuperadminGymsWriteRepository {
  /** Inserts a new tenant row and returns mapped domain object. */
  async createGym(
    manager: EntityManager,
    input: CreatePlatformGymPersistenceInput,
  ): Promise<SuperadminGymDomain> {
    const repo = manager.getRepository(PlatformGymEntity);
    const saved = await repo.save(repo.create(input));
    return SuperadminGymMapper.toDomain(saved);
  }

  /** Updates mutable fields inside an active transaction and returns reloaded entity. */
  async updateGymFields(
    manager: EntityManager,
    gymId: string,
    patch: QueryDeepPartialEntity<PlatformGymEntity>,
  ): Promise<SuperadminGymDomain | null> {
    const repo = manager.getRepository(PlatformGymEntity);
    await repo.update({ id: gymId }, patch);
    const reloaded = await repo.findOne({ where: { id: gymId } });
    return reloaded ? SuperadminGymMapper.toDomain(reloaded) : null;
  }

  /** Soft-deletes a gym tenant row without losing history (Rule 29). */
  async softDeleteGym(manager: EntityManager, gymId: string): Promise<void> {
    await manager.getRepository(PlatformGymEntity).softDelete({ id: gymId });
  }

  /** Appends an immutable record to platform_gym_lifecycle_events (Rule 39). */
  async appendLifecycleEvent(
    manager: EntityManager,
    input: {
      gymId: string;
      eventType: string;
      fromValue: string | null;
      toValue: string;
      reason: string | null;
      note: string | null;
      actorId: string;
      actorName: string;
      attemptId?: string | null;
    },
  ): Promise<void> {
    const payload: QueryDeepPartialEntity<PlatformGymLifecycleEventEntity> = {
      gymId: input.gymId,
      eventType: input.eventType,
      fromValue: input.fromValue,
      toValue: input.toValue,
      reason: input.reason,
      note: input.note,
      actorId: input.actorId,
      actorName: input.actorName,
      attemptId: input.attemptId ?? null,
    };
    await manager.getRepository(PlatformGymLifecycleEventEntity).insert(payload);
  }

  /** Writes transactional outbox event and redacted immutable audit log atomically (Rules 8A.1 & 30). */
  async recordEventAndAudit(manager: EntityManager, input: AuditAndEventInput): Promise<void> {
    const now = new Date();
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.gymId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: 'platform_gyms',
      entityId: input.gymId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
