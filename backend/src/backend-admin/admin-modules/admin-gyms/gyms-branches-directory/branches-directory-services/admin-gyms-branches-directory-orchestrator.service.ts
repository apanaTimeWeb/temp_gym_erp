// RESPONSIBILITY: Orchestrates idempotent branch create/update/status writes with SaaS branch_limit quota, last-active guard, audit, and outbox events (Rules 8A.1, 30, 39, 75, 103).
// FLOW: CommandController -> OrchestratorService -> IdempotencyService -> MasterDB quota check -> UnitOfWork(TENANT_DB) -> WriteRepo -> ResponseDTO.

import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import {
  ALLOWED_BRANCH_UPDATE_COLUMNS,
  BRANCH_DIRECTORY_EVENTS,
  BRANCH_DIRECTORY_LIMITS,
  BranchStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import {
  AdminGymsBranchesDirectoryDuplicateCodeException,
  AdminGymsBranchesDirectoryEmptyUpdateException,
  AdminGymsBranchesDirectoryInvalidBranchIdException,
  AdminGymsBranchesDirectoryInvalidStatusTransitionException,
  AdminGymsBranchesDirectoryLastActiveException,
  AdminGymsBranchesDirectoryMutationFailedException,
  AdminGymsBranchesDirectoryNotFoundException,
  AdminGymsBranchesDirectoryQuotaExceededException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';
import { AdminGymsBranchesDirectoryMapper } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-mappers/admin-gyms-branches-directory.mapper';
import { AdminGymsBranchesDirectoryWriteRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-write.repository';
import {
  assertValidBranchTimePair,
  assertValidBranchTimezone,
  buildBranchAuditSnapshot,
  isPgUniqueViolation,
  toZeroAggregateSummaryRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-write.utils';

import type { CreateBranchDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-create.dto';
import type { AdminGymsBranchesDirectoryResponseDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-response.dto';
import type {
  UpdateBranchDto,
  UpdateBranchStatusDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-update.dto';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type BranchCommandBody = {
  success: true;
  message: string;
  data: AdminGymsBranchesDirectoryResponseDto;
  requestId: string;
};

/** Coordinates idempotent branch mutations with SaaS plan quota checks and serialized row locks. */
@Injectable()
export class AdminGymsBranchesDirectoryOrchestratorService {
  private readonly logger = new Logger(AdminGymsBranchesDirectoryOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: AdminGymsBranchesDirectoryWriteRepository,
  ) {}

  private async resolvePlanBranchLimit(gymId: string): Promise<number | null> {
    const masterDs = await this.masterDb.getDataSource();
    const raw: unknown = await masterDs.query(
      `SELECT p."branch_limit"
       FROM "platform_saas_subscriptions" s
       INNER JOIN "platform_saas_plans" p ON p."id" = s."plan_id" AND p."deleted_at" IS NULL
       WHERE s."gym_id" = $1::uuid
         AND s."deleted_at" IS NULL
         AND s."status" IN ('ACTIVE', 'TRIAL')
       ORDER BY s."updated_at" DESC, s."created_at" DESC
       LIMIT 1`,
      [gymId],
    );
    const rows = Array.isArray(raw) ? (raw as Array<{ branch_limit?: number | string | null }>) : [];
    const limit = Number(rows[0]?.branch_limit ?? 0);
    return Number.isFinite(limit) && limit > 0 ? limit : null;
  }

  private buildUpdatePatch(
    dto: UpdateBranchDto,
  ): Partial<Record<keyof typeof ALLOWED_BRANCH_UPDATE_COLUMNS, unknown>> {
    const patch: Partial<Record<keyof typeof ALLOWED_BRANCH_UPDATE_COLUMNS, unknown>> = {};
    for (const key of Object.keys(ALLOWED_BRANCH_UPDATE_COLUMNS) as Array<keyof typeof ALLOWED_BRANCH_UPDATE_COLUMNS>) {
      if (dto[key] !== undefined) patch[key] = dto[key];
    }
    return patch;
  }

  private mapError(err: unknown, context: string): never {
    if (err instanceof HttpException) throw err;
    if (isPgUniqueViolation(err)) {
      throw new AdminGymsBranchesDirectoryDuplicateCodeException('duplicate');
    }
    this.logger.error(context, err instanceof Error ? err.stack : undefined);
    throw new AdminGymsBranchesDirectoryMutationFailedException();
  }

  /** Creates a new branch atomically enforcing SaaS plan branch_limit and unique branch code. */
  async createBranch(
    dto: CreateBranchDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<BranchCommandBody>> {
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const timezone = dto.timezone ?? BRANCH_DIRECTORY_LIMITS.DEFAULT_TIMEZONE;
    const currency = dto.currency ?? BRANCH_DIRECTORY_LIMITS.DEFAULT_CURRENCY;
    assertValidBranchTimezone(timezone);
    assertValidBranchTimePair(dto.openingTime, dto.closingTime);

    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<BranchCommandBody>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST /api/v1/admin/branches', idempotencyKey, payload: dto },
      async () => {
        try {
          const branchLimit = await this.resolvePlanBranchLimit(gymId);
          const created = await this.unitOfWork.execute(dataSource, async (session) => {
            const existing = await this.writeRepo.lockTenantBranches(session.manager, gymId);
            const activeCount = existing.filter((row) => row.is_active).length;
            if (branchLimit !== null && activeCount >= branchLimit) {
              throw new AdminGymsBranchesDirectoryQuotaExceededException(activeCount, branchLimit);
            }
            if (await this.writeRepo.existsDuplicateCode(session.manager, gymId, dto.code)) {
              throw new AdminGymsBranchesDirectoryDuplicateCodeException(dto.code);
            }
            const shouldBePrimary = existing.length === 0 || Boolean(dto.isPrimary);
            if (shouldBePrimary && existing.length > 0) {
              await this.writeRepo.clearPrimaryFlag(session.manager, gymId);
            }
            const row = await this.writeRepo.insertBranch(session.manager, {
              gymId, code: dto.code, name: dto.name, gstNumber: dto.gstNumber ?? null,
              phone: dto.phone ?? null, email: dto.email ?? null, address: dto.address ?? null,
              city: dto.city ?? null, state: dto.state ?? null, openingTime: dto.openingTime ?? null,
              closingTime: dto.closingTime ?? null, maxCapacity: dto.maxCapacity ?? null,
              timezone, currency, isPrimary: shouldBePrimary,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: BRANCH_DIRECTORY_EVENTS.CREATED, gymId, branchId: row.id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: null, newValue: buildBranchAuditSnapshot(row),
              eventPayload: { branchId: row.id, code: row.code, name: row.name, isPrimary: row.is_primary },
            });
            return row;
          });
          const data = AdminGymsBranchesDirectoryMapper.toResponseDto(
            AdminGymsBranchesDirectoryMapper.toDomain(toZeroAggregateSummaryRow(created)), false,
          );
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: 'Branch created successfully.', data, requestId } };
        } catch (err) {
          this.mapError(err, `Failed to create branch for gymId=${gymId}`);
        }
      },
    );
  }

  /** Updates mutable branch metadata atomically with code uniqueness and timezone/time validation. */
  async updateBranch(
    branchId: string,
    dto: UpdateBranchDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<BranchCommandBody>> {
    if (!UUID_PATTERN.test(branchId)) throw new AdminGymsBranchesDirectoryInvalidBranchIdException();
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const patch = this.buildUpdatePatch(dto);
    if (Object.keys(patch).length === 0) throw new AdminGymsBranchesDirectoryEmptyUpdateException();
    if (dto.timezone !== undefined) assertValidBranchTimezone(dto.timezone);

    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<BranchCommandBody>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/admin/branches/${branchId}`, idempotencyKey, payload: { branchId, ...dto } },
      async () => {
        try {
          const updated = await this.unitOfWork.execute(dataSource, async (session) => {
            const branches = await this.writeRepo.lockTenantBranches(session.manager, gymId);
            const current = branches.find((row) => row.id === branchId);
            if (!current) throw new AdminGymsBranchesDirectoryNotFoundException(branchId);
            assertValidBranchTimePair(
              dto.openingTime !== undefined ? dto.openingTime : current.opening_time,
              dto.closingTime !== undefined ? dto.closingTime : current.closing_time,
            );
            if (dto.code !== undefined && dto.code.toUpperCase() !== current.code.toUpperCase()) {
              if (await this.writeRepo.existsDuplicateCode(session.manager, gymId, dto.code, branchId)) {
                throw new AdminGymsBranchesDirectoryDuplicateCodeException(dto.code);
              }
            }
            if (dto.isPrimary === true && !current.is_primary) {
              await this.writeRepo.clearPrimaryFlag(session.manager, gymId, branchId);
            }
            const row = await this.writeRepo.updateBranch(session.manager, gymId, branchId, patch);
            if (!row) throw new AdminGymsBranchesDirectoryNotFoundException(branchId);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: BRANCH_DIRECTORY_EVENTS.UPDATED, gymId, branchId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: buildBranchAuditSnapshot(current), newValue: buildBranchAuditSnapshot(row),
              eventPayload: { branchId, fields: Object.keys(patch) },
            });
            return row;
          });
          const data = AdminGymsBranchesDirectoryMapper.toResponseDto(
            AdminGymsBranchesDirectoryMapper.toDomain(toZeroAggregateSummaryRow(updated)), false,
          );
          return { statusCode: HttpStatus.OK, body: { success: true, message: 'Branch updated successfully.', data, requestId } };
        } catch (err) {
          this.mapError(err, `Failed to update branch branchId=${branchId}`);
        }
      },
    );
  }

  /** Toggles ACTIVE <-> INACTIVE enforcing SaaS plan quota on reactivate and last-active guard on deactivate. */
  async updateBranchStatus(
    branchId: string,
    dto: UpdateBranchStatusDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<BranchCommandBody>> {
    if (!UUID_PATTERN.test(branchId)) throw new AdminGymsBranchesDirectoryInvalidBranchIdException();
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const targetActive = dto.status === BranchStatus.ACTIVE;

    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<BranchCommandBody>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/admin/branches/${branchId}/status`, idempotencyKey, payload: { branchId, ...dto } },
      async () => {
        try {
          const branchLimit = targetActive ? await this.resolvePlanBranchLimit(gymId) : null;
          const updated = await this.unitOfWork.execute(dataSource, async (session) => {
            const branches = await this.writeRepo.lockTenantBranches(session.manager, gymId);
            const current = branches.find((row) => row.id === branchId);
            if (!current) throw new AdminGymsBranchesDirectoryNotFoundException(branchId);
            if (current.is_active === targetActive) {
              throw new AdminGymsBranchesDirectoryInvalidStatusTransitionException(dto.status);
            }
            const activeCount = branches.filter((row) => row.is_active).length;
            if (!targetActive && activeCount <= 1) throw new AdminGymsBranchesDirectoryLastActiveException();
            if (targetActive && branchLimit !== null && activeCount >= branchLimit) {
              throw new AdminGymsBranchesDirectoryQuotaExceededException(activeCount, branchLimit);
            }
            const row = await this.writeRepo.updateBranchStatus(session.manager, gymId, branchId, targetActive);
            if (!row) throw new AdminGymsBranchesDirectoryNotFoundException(branchId);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: BRANCH_DIRECTORY_EVENTS.STATUS_CHANGED, gymId, branchId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: current.is_active ? BranchStatus.ACTIVE : BranchStatus.INACTIVE },
              newValue: { status: dto.status, reason: dto.reason ?? null },
              eventPayload: { branchId, status: dto.status, reason: dto.reason ?? null },
            });
            return row;
          });
          const data = AdminGymsBranchesDirectoryMapper.toResponseDto(
            AdminGymsBranchesDirectoryMapper.toDomain(toZeroAggregateSummaryRow(updated)), false,
          );
          return { statusCode: HttpStatus.OK, body: { success: true, message: 'Branch status updated successfully.', data, requestId } };
        } catch (err) {
          this.mapError(err, `Failed to change branch status branchId=${branchId}`);
        }
      },
    );
  }
}
