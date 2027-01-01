// RESPONSIBILITY: Atomic orchestrator for POST /api/v1/admin/data-export/requests enforcing Rule 103 idempotency, Rule 110 48h expiry, and EXPORT.DATA.REQUESTED outbox enqueue.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(insert + outbox + audit) -> 202 Accepted { status: 'QUEUED' }.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import {
  DATA_EXPORT_EVENTS,
  DATA_EXPORT_LIMITS,
  DATA_EXPORT_MESSAGES,
  DATA_EXPORT_PATTERNS,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-constants/admin-data-export-requests.constants';
import {
  assertExportDateRange,
  computeExportExpiresAt,
  normalizeExportFormat,
  normalizeExportType,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-domain/admin-data-export-requests.domain';
import {
  DataExportBranchNotFoundException,
  DataExportInvalidDatesException,
  DataExportInvalidFormatException,
  DataExportInvalidIdException,
  DataExportInvalidTypeException,
  DataExportMutationFailedException,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-exceptions/admin-data-export-requests.exceptions';
import { AdminDataExportRequestsReadRepository } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/admin-data-export-requests-read.repository';
import { AdminDataExportRequestsWriteRepository } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/admin-data-export-requests-write.repository';

import type { CreateDataExportRequestDto } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-dto/admin-data-export-requests-write.dto';
import type { DataExportQueuedResult } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-types/admin-data-export-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Enqueues async tenant export requests durably without generating files inside the HTTP request transaction. */
@Injectable()
export class AdminDataExportRequestsOrchestratorService {
  private readonly logger = new Logger(AdminDataExportRequestsOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminDataExportRequestsReadRepository,
    private readonly writeRepo: AdminDataExportRequestsWriteRepository,
  ) {}

  async createExportRequest(
    actor: AuthenticatedActor,
    dto: CreateDataExportRequestDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<DataExportQueuedResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const exportType = normalizeExportType(dto.dataType);
    const exportFormat = normalizeExportFormat(dto.format);
    assertExportDateRange(dto.fromDate, dto.toDate);
    const branchId = dto.branchId && dto.branchId.toUpperCase() !== 'ALL' ? dto.branchId.toLowerCase() : null;
    if (branchId && !DATA_EXPORT_PATTERNS.UUID.test(branchId)) throw new DataExportInvalidIdException();
    const presetId = dto.presetId ? sanitizePlainText(dto.presetId).slice(0, DATA_EXPORT_LIMITS.MAX_PRESET_LENGTH) || null : null;
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<DataExportQueuedResult>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST:/api/v1/admin/data-export/requests',
        idempotencyKey,
        payload: { exportType, exportFormat, branchId, fromDate: dto.fromDate, toDate: dto.toDate, presetId },
      },
      async () => {
        try {
          if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) {
            throw new DataExportBranchNotFoundException();
          }
          const jobId = generateUuidV4();
          const expiresAt = computeExportExpiresAt();
          await this.unitOfWork.execute(dataSource, async (session) => {
            await this.writeRepo.insertRequest(session.manager, {
              id: jobId,
              gymId,
              branchId,
              requestedByUserId: actor.userId,
              exportType,
              exportFormat,
              fromDate: dto.fromDate,
              toDate: dto.toDate,
              presetId,
              expiresAt,
            });
            const snapshot = {
              exportRequestId: jobId,
              exportType,
              exportFormat,
              branchId,
              fromDate: dto.fromDate,
              toDate: dto.toDate,
              presetId,
              expiresAt: expiresAt.toISOString(),
            };
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId,
              branchId,
              actorId: actor.userId,
              actorRole: actor.role,
              aggregateId: jobId,
              correlationId: requestId,
              eventName: DATA_EXPORT_EVENTS.REQUESTED,
              eventPayload: snapshot,
              newValue: snapshot,
            });
          });

          return {
            statusCode: HttpStatus.ACCEPTED,
            body: {
              success: true,
              message: DATA_EXPORT_MESSAGES.QUEUED,
              data: {
                requestId: jobId,
                status: 'QUEUED',
                dataType: exportType,
                format: exportFormat,
                fromDate: dto.fromDate,
                toDate: dto.toDate,
                branchId,
                expiresAt: expiresAt.toISOString(),
              },
              requestId,
            },
          };
        } catch (error) {
          if (
            error instanceof DataExportInvalidIdException ||
            error instanceof DataExportInvalidDatesException ||
            error instanceof DataExportInvalidTypeException ||
            error instanceof DataExportInvalidFormatException ||
            error instanceof DataExportBranchNotFoundException
          ) { throw error; }
          this.logger.error(`Data export enqueue failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
          throw new DataExportMutationFailedException();
        }
      },
    );
  }
}
