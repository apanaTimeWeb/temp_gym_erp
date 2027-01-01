// RESPONSIBILITY: Transactional TENANT_DB writes for data_export_requests enqueue, events_outbox, and audit_logs (Rules 0A.2, 8A.1, 30, 50, 99, 110).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { DATA_EXPORT_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-constants/admin-data-export-requests.constants';
import {
  DataExportRequestEntity,
  DataExportStatus,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/data-export-request.entity';

import type {
  DataExportAuditEventInput,
  DataExportInsertInput,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-types/admin-data-export-requests.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction (zero public URLs/file bytes stored). */
@Injectable()
export class AdminDataExportRequestsWriteRepository {
  async insertRequest(manager: EntityManager, input: DataExportInsertInput): Promise<void> {
    await manager.getRepository(DataExportRequestEntity).insert({
      id: input.id,
      gymId: input.gymId,
      branchId: input.branchId,
      requestedByUserId: input.requestedByUserId,
      exportType: input.exportType,
      exportFormat: input.exportFormat,
      fromDate: input.fromDate,
      toDate: input.toDate,
      presetId: input.presetId,
      objectKey: null,
      failureCode: null,
      completedAt: null,
      status: DataExportStatus.PENDING,
      expiresAt: input.expiresAt,
    });
  }

  async recordEventAndAudit(manager: EntityManager, input: DataExportAuditEventInput): Promise<void> {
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
      entityType: DATA_EXPORT_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
