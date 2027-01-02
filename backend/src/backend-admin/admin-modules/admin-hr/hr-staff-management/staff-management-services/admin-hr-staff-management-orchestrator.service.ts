// RESPONSIBILITY: Orchestrates idempotent, PII-encrypted, audited staff CRUD & bulk deactivate inside UnitOfWork (Rules 8A.1, 8B, 53, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> WriteRepo -> afterCommit cache invalidation.
// ARCHITECTURE-EXCEPTION: Rule 75 [cohesive staff CRUD + bulk deactivate + quota guard orchestrator within 1.5x cap] [2027-06-30]

import { BadRequestException, ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  HR_STAFF_CACHE_CONFIG,
  HR_STAFF_EVENTS,
  HR_STAFF_PATTERNS,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-constants/admin-hr-staff-management.constants';
import {
  generateEmployeeCode,
  resolveNextStaffStatus,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-domain/admin-hr-staff-management.domain';
import {
  HrStaffBranchNotFoundException,
  HrStaffDuplicateCodeException,
  HrStaffDuplicateEmailException,
  HrStaffInvalidIdException,
  HrStaffMutationFailedException,
  HrStaffNotFoundException,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-exceptions/admin-hr-staff-management.exceptions';
import {
  buildStaffInsertValues,
  buildStaffUpdatePatch,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-mappers/admin-hr-staff-management-write.mapper';
import { mapStaffRowToWire } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-mappers/admin-hr-staff-management.mapper';
import { AdminHrStaffManagementReadRepository } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/admin-hr-staff-management-read.repository';
import { AdminHrStaffManagementWriteRepository } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/admin-hr-staff-management-write.repository';
import { StaffStatus } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';
import {
  AdminHrStaffManagementAuthAccountService,
  type ProvisionedStaffAccount,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-auth-account.service';
import {
  hashSensitiveForIdempotency,
  parseCivilIsoDate,
  redactStaffAuditPayload,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-pii.utils';

import type {
  CreateStaffDto,
  UpdateStaffDto,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-write.dto';
import type {
  IdempotentStaffResult,
  StaffWire,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-types/admin-hr-staff-management.types';
import type { EntityManager } from 'typeorm';

const SENSITIVE_IDEM_FIELDS = new Set(['temporaryPassword', 'aadhaar', 'upiId', 'bankAccountNumber', 'panNumber']);
const FORBIDDEN_ADMIN_ASSIGN_ROLES = new Set(['SUPERADMIN', 'SUPER_ADMIN', 'PLATFORM_ADMIN']);
const SAFE_ADMIN_STAFF_ROLE_PATTERN = /^[A-Z][A-Z0-9 _-]{1,39}$/;

/** Transactional orchestrator enforcing idempotency, branch ownership, AES encryption, and redacted auditing. */
@Injectable()
export class AdminHrStaffManagementOrchestratorService {
  private readonly logger = new Logger(AdminHrStaffManagementOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly encryption: AesEncryptionService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: AdminHrStaffManagementReadRepository,
    private readonly writeRepo: AdminHrStaffManagementWriteRepository,
    @Optional() private readonly masterDb?: MasterDataSourceProvider,
    @Optional() private readonly authAccountService?: AdminHrStaffManagementAuthAccountService,
  ) {}

  private async assertStaffQuotaAvailable(gymId: string): Promise<void> {
    if (!this.masterDb) return;
    const mds = await this.masterDb.getDataSource();
    const limitRows = (await mds.query(
      `SELECT p."max_staff"
       FROM "platform_saas_subscriptions" s
       JOIN "platform_saas_plans" p ON p."id" = s."plan_id" AND p."deleted_at" IS NULL
       WHERE s."gym_id" = $1::uuid AND s."deleted_at" IS NULL AND s."status" IN ('ACTIVE','TRIAL','PAST_DUE')
       ORDER BY s."expires_at" DESC NULLS LAST, s."created_at" DESC
       LIMIT 1`,
      [gymId],
    )) as Array<{ max_staff?: number | null }>;
    let maxStaff = limitRows[0]?.max_staff;
    if (maxStaff === undefined) {
      const labelRows = (await mds.query(
        `SELECT p."max_staff"
         FROM "platform_gyms" g
         JOIN "platform_saas_plans" p ON (p."id"::text = g."plan_label" OR UPPER(p."code") = UPPER(g."plan_label") OR UPPER(p."name") = UPPER(g."plan_label")) AND p."deleted_at" IS NULL
         WHERE g."id" = $1::uuid AND g."deleted_at" IS NULL
         LIMIT 1`,
        [gymId],
      )) as Array<{ max_staff?: number | null }>;
      maxStaff = labelRows[0]?.max_staff;
    }
    if (!maxStaff || maxStaff <= 0) return;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const countRows = (await ds.query(
      `SELECT COUNT(*)::int AS "c" FROM "staff" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`,
      [gymId],
    )) as Array<{ c?: number | string }>;
    const current = Number(countRows[0]?.c ?? 0);
    if (current >= maxStaff) {
      throw new ConflictException({
        message: `Staff quota exceeded for current plan (${current}/${maxStaff}).`,
        error: 'CONFLICT',
        errorCode: 'HR_STAFF.QUOTA.EXCEEDED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
  }

  /** Creates a new staff record and multi-branch assignments atomically with idempotency. */
  async createStaff(dto: CreateStaffDto, idempotencyKey: string | undefined): Promise<IdempotentStaffResult<StaffWire>> {
    this.assertAssignableStaffRole(dto.role);
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const joinDate = dto.joinDate ? parseCivilIsoDate(dto.joinDate) : new Date().toISOString().slice(0, 10);
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.executeSafe('create', gymId, requestId, () =>
      this.idempotency.executeOnce(
        {
          dataSource, actorId: actor.userId, tenantScope: `GYM:${gymId}`,
          endpoint: 'POST /api/v1/admin/hr/staff', idempotencyKey,
          payload: this.fingerprintPayload(dto as unknown as Record<string, unknown>),
        },
        async () => {
          await this.assertStaffQuotaAvailable(gymId);
          let provisioned: ProvisionedStaffAccount | null = null;
          if (dto.temporaryPassword && this.authAccountService) {
            const preBranch = await this.readRepo.findActiveBranches(dataSource.manager, gymId, [dto.primaryBranchId ?? dto.branch ?? ''].filter(Boolean));
            const branchHint = preBranch[0]?.id;
            if (!branchHint) throw new HrStaffBranchNotFoundException();
            provisioned = await this.authAccountService.provisionLoginAccount({
              gymId, primaryBranchId: branchHint, email: dto.email, fullName: dto.name,
              roleCode: dto.role, password: dto.temporaryPassword, isActive: dto.isActive !== false,
            });
          }
          let created: StaffWire;
          try {
            created = await this.unitOfWork.execute(dataSource, async (session) => {
              const resolved = await this.resolveBranches(session.manager, gymId, dto.primaryBranchId ?? dto.branch, dto.assignedBranches);
              const employeeCode = dto.employeeId ? sanitizePlainText(dto.employeeId).toUpperCase() : generateEmployeeCode();
              const values = buildStaffInsertValues(
                dto, { gymId, primaryBranchId: resolved.primaryBranchId, employeeCode, currency: resolved.currency, joinDate, userId: provisioned?.userId ?? null },
                (p) => this.encryption.encrypt(p),
              );
              const staffId = await this.writeRepo.insertStaff(session.manager, values);
              await this.writeRepo.syncBranchAssignments(session.manager, gymId, staffId, resolved.primaryBranchId, resolved.assignedBranchIds);
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: HR_STAFF_EVENTS.CREATED, gymId, branchId: resolved.primaryBranchId, aggregateId: staffId,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
                newValue: redactStaffAuditPayload({ ...(dto as unknown as Record<string, unknown>), employeeCode }),
                eventPayload: { gymId, staffId, employeeCode, primaryBranchId: resolved.primaryBranchId, accountProvisioned: Boolean(provisioned) },
              });
              session.onAfterCommit(() => this.redisCache.delMany([this.detailKey(gymId, staffId)]));
              const row = await this.readRepo.findById(gymId, staffId, session.manager);
              if (!row) throw new HrStaffNotFoundException();
              return mapStaffRowToWire(row, (c) => this.encryption.decrypt(c));
            });
          } catch (tenantErr) {
            await this.authAccountService?.rollbackProvisionedAccount(provisioned);
            throw tenantErr;
          }
          return { statusCode: HttpStatus.CREATED, body: { success: true as const, message: 'Staff member created successfully.', data: created, requestId } };
        },
      ),
    );
  }

  /** Partially updates one staff record preserving masked PII placeholders and rejecting Finance fields. */
  async updateStaff(staffId: string, dto: UpdateStaffDto, idempotencyKey: string | undefined): Promise<IdempotentStaffResult<StaffWire>> {
    if (dto.role !== undefined) this.assertAssignableStaffRole(dto.role);
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    this.assertUuid(staffId);
    const joinDate = dto.joinDate !== undefined ? parseCivilIsoDate(dto.joinDate) : undefined;
    const terminationDate = dto.terminationDate !== undefined ? parseCivilIsoDate(dto.terminationDate) : undefined;
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.executeSafe('update', gymId, requestId, () =>
      this.idempotency.executeOnce(
        {
          dataSource, actorId: actor.userId, tenantScope: `GYM:${gymId}`,
          endpoint: `PATCH /api/v1/admin/hr/staff/${staffId}`, idempotencyKey,
          payload: this.fingerprintPayload(dto as unknown as Record<string, unknown>),
        },
        async () => {
          const syncCtx: { existingUserId: string | null; primaryBranchId: string; roleCode: string; nextActive: boolean; newlyProvisioned: ProvisionedStaffAccount | null } = {
            existingUserId: null, primaryBranchId: '', roleCode: '', nextActive: true, newlyProvisioned: null,
          };
          let updated: StaffWire;
          try {
            updated = await this.unitOfWork.execute(dataSource, async (session) => {
              const existing = await this.writeRepo.lockActiveById(session.manager, gymId, staffId);
              if (!existing) throw new HrStaffNotFoundException();

              let primaryBranchId = existing.primaryBranchId;
              let assignedBranchIds: string[] | undefined;
              if (dto.primaryBranchId !== undefined || dto.branch !== undefined || dto.assignedBranches !== undefined) {
                const preserved = dto.assignedBranches === undefined
                  ? await this.readRepo.findActiveBranchIdsForStaff(session.manager, gymId, staffId)
                  : dto.assignedBranches;
                const resolved = await this.resolveBranches(session.manager, gymId, dto.primaryBranchId ?? dto.branch ?? existing.primaryBranchId, preserved);
                primaryBranchId = resolved.primaryBranchId;
                assignedBranchIds = resolved.assignedBranchIds;
              }
              const nextStatus = resolveNextStaffStatus(existing.status, dto.isActive);
              const nextRole = dto.role ?? existing.roleCode;
              if (!existing.userId && dto.temporaryPassword && this.authAccountService) {
                syncCtx.newlyProvisioned = await this.authAccountService.provisionLoginAccount({
                  gymId, primaryBranchId, email: dto.email ?? existing.email, fullName: dto.name ?? existing.fullName,
                  roleCode: nextRole, password: dto.temporaryPassword, isActive: nextStatus === StaffStatus.ACTIVE,
                });
              }
              const patch = buildStaffUpdatePatch(dto, existing, { primaryBranchId, joinDate, terminationDate }, (p) => this.encryption.encrypt(p));
              if (syncCtx.newlyProvisioned) patch.userId = syncCtx.newlyProvisioned.userId;
              await this.writeRepo.updateStaff(session.manager, gymId, staffId, patch);
              if (assignedBranchIds !== undefined) {
                await this.writeRepo.syncBranchAssignments(session.manager, gymId, staffId, primaryBranchId, assignedBranchIds);
              }
              syncCtx.existingUserId = existing.userId;
              syncCtx.primaryBranchId = primaryBranchId;
              syncCtx.roleCode = nextRole;
              syncCtx.nextActive = nextStatus === StaffStatus.ACTIVE;
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: HR_STAFF_EVENTS.UPDATED, gymId, branchId: primaryBranchId, aggregateId: staffId,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { status: existing.status, salaryMinor: existing.salaryMinor },
                newValue: redactStaffAuditPayload({ ...(dto as unknown as Record<string, unknown>), status: nextStatus }),
                eventPayload: { gymId, staffId, status: nextStatus },
              });
              session.onAfterCommit(() => this.redisCache.delMany([this.detailKey(gymId, staffId)]));
              const row = await this.readRepo.findById(gymId, staffId, session.manager);
              if (!row) throw new HrStaffNotFoundException();
              return mapStaffRowToWire(row, (c) => this.encryption.decrypt(c));
            });
          } catch (tenantErr) {
            await this.authAccountService?.rollbackProvisionedAccount(syncCtx.newlyProvisioned);
            throw tenantErr;
          }
          if (syncCtx.existingUserId && this.authAccountService) {
            await this.authAccountService.syncMembershipOnUpdate({
              userId: syncCtx.existingUserId, gymId, primaryBranchId: syncCtx.primaryBranchId,
              roleCode: dto.role !== undefined ? syncCtx.roleCode : undefined,
              isActive: dto.isActive !== undefined ? syncCtx.nextActive : undefined,
              temporaryPassword: dto.temporaryPassword,
            });
          }
          return { statusCode: HttpStatus.OK, body: { success: true as const, message: 'Staff member updated successfully.', data: updated, requestId } };
        },
      ),
    );
  }

  /** Soft-deletes a staff member and deactivates their branch assignments atomically. */
  async deleteStaff(staffId: string, idempotencyKey: string | undefined): Promise<IdempotentStaffResult<null>> {
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    this.assertUuid(staffId);
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.executeSafe('delete', gymId, requestId, () =>
      this.idempotency.executeOnce(
        { dataSource, actorId: actor.userId, tenantScope: `GYM:${gymId}`, endpoint: `DELETE /api/v1/admin/hr/staff/${staffId}`, idempotencyKey, payload: { id: staffId } },
        async () => {
          let deletedUserId: string | null = null;
          await this.unitOfWork.execute(dataSource, async (session) => {
            const existing = await this.writeRepo.lockActiveById(session.manager, gymId, staffId);
            if (!existing) throw new HrStaffNotFoundException();
            if (existing.userId && existing.userId === actor.userId) {
              throw new ConflictException({
                message: 'You cannot delete your own linked staff profile.',
                error: ERROR_CATEGORIES.CONFLICT,
                errorCode: 'HR_STAFF.DELETE.SELF_DELETE_FORBIDDEN',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            const affected = await this.writeRepo.softDeleteStaff(session.manager, gymId, staffId);
            if (affected === 0) throw new HrStaffNotFoundException();
            deletedUserId = existing.userId;
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: HR_STAFF_EVENTS.DELETED, gymId, branchId: null, aggregateId: staffId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { deleted: false }, newValue: { deleted: true, status: StaffStatus.TERMINATED },
              eventPayload: { gymId, staffId },
            });
            session.onAfterCommit(() => this.redisCache.delMany([this.detailKey(gymId, staffId)]));
          });
          if (deletedUserId && this.authAccountService) {
            await this.authAccountService.deactivateMemberships(gymId, [deletedUserId], true);
          }
          return { statusCode: HttpStatus.OK, body: { success: true as const, message: 'Staff member removed successfully.', data: null, requestId } };
        },
      ),
    );
  }

  /** Bulk-deactivates matching active staff scoped strictly to gymId with audit + outbox. */
  async bulkDeactivateStaff(ids: readonly string[], idempotencyKey: string | undefined): Promise<IdempotentStaffResult<null>> {
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.executeSafe('bulk-deactivate', gymId, requestId, () =>
      this.idempotency.executeOnce(
        { dataSource, actorId: actor.userId, tenantScope: `GYM:${gymId}`, endpoint: 'POST /api/v1/admin/hr/staff/bulk-deactivate', idempotencyKey, payload: { ids: [...ids].sort() } },
        async () => {
          let deactivatedUserIds: string[] = [];
          await this.unitOfWork.execute(dataSource, async (session) => {
            const includesSelf = await this.writeRepo.containsLinkedUser(session.manager, gymId, ids, actor.userId);
            if (includesSelf) {
              throw new ConflictException({
                message: 'You cannot deactivate your own linked staff profile.',
                error: ERROR_CATEGORIES.CONFLICT,
                errorCode: 'HR_STAFF.BULK_DEACTIVATE.SELF_DEACTIVATE_FORBIDDEN',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            const updatedIds = await this.writeRepo.bulkDeactivate(session.manager, gymId, ids);
            const linkedRows = updatedIds.length > 0
              ? ((await session.manager.query(
                  `SELECT "user_id" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = ANY($2::uuid[]) AND "user_id" IS NOT NULL`,
                  [gymId, updatedIds],
                )) as Array<{ user_id: string }>)
              : [];
            deactivatedUserIds = linkedRows.map((r) => r.user_id);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: HR_STAFF_EVENTS.BULK_DEACTIVATED, gymId, branchId: null, aggregateId: gymId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: null, newValue: { requestedCount: ids.length, deactivatedCount: updatedIds.length },
              eventPayload: { gymId, deactivatedIds: updatedIds },
            });
            session.onAfterCommit(() => {
              this.redisCache.delMany(updatedIds.map((id) => this.detailKey(gymId, id)));
            });
          });
          if (deactivatedUserIds.length > 0 && this.authAccountService) {
            await this.authAccountService.deactivateMemberships(gymId, deactivatedUserIds, false);
          }
          return { statusCode: HttpStatus.OK, body: { success: true as const, message: 'Staff deactivated successfully.', data: null, requestId } };
        },
      ),
    );
  }

  /** Approves or rejects a PENDING leave request atomically with CAS guard and audit log (IMP-0066). */
  async decideLeaveRequest(
    leaveId: string,
    rawStatus: string | undefined,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentStaffResult<{ id: string; status: string }>> {
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    this.assertUuid(leaveId);
    const nextStatus = (rawStatus ?? '').trim().toUpperCase();
    if (nextStatus !== 'APPROVED' && nextStatus !== 'REJECTED') {
      throw new BadRequestException({
        message: 'Leave decision status must be APPROVED or REJECTED.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: 'HR_STAFF.LEAVE.INVALID_STATUS',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.executeSafe('leave-decision', gymId, requestId, () =>
      this.idempotency.executeOnce(
        {
          dataSource, actorId: actor.userId, tenantScope: `GYM:${gymId}`,
          endpoint: `PATCH /api/v1/admin/hr/staff/leaves/${leaveId}`, idempotencyKey,
          payload: { leaveId, status: nextStatus },
        },
        async () => {
          const decided = await this.unitOfWork.execute(dataSource, async (session) => {
            const locked = (await session.manager.query(
              `SELECT "id", "branch_id", "staff_id", "status" FROM "trainer_leave_requests"
               WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
               FOR UPDATE`,
              [leaveId, gymId],
            )) as Array<{ id: string; branch_id: string | null; staff_id: string; status: string }>;
            const row = locked[0];
            if (!row) throw new HrStaffNotFoundException();
            if (String(row.status) !== 'PENDING') {
              throw new ConflictException({
                message: `Leave request is already ${String(row.status)}.`,
                error: ERROR_CATEGORIES.CONFLICT,
                errorCode: 'HR_STAFF.LEAVE.ALREADY_DECIDED',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            await session.manager.query(
              `UPDATE "trainer_leave_requests"
               SET "status" = $3::tr_leaves_status_enum, "updated_at" = now()
               WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
              [leaveId, gymId, nextStatus],
            );
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: HR_STAFF_EVENTS.UPDATED, gymId, branchId: row.branch_id, aggregateId: leaveId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: 'PENDING' }, newValue: { status: nextStatus, entity: 'trainer_leave_requests' },
              eventPayload: { gymId, leaveId, staffId: row.staff_id, status: nextStatus },
            });
            return { id: leaveId, status: nextStatus };
          });
          return {
            statusCode: HttpStatus.OK,
            body: { success: true as const, message: `Leave request ${nextStatus.toLowerCase()}.`, data: decided, requestId },
          };
        },
      ),
    );
  }

  private async resolveBranches(manager: EntityManager, gymId: string, primaryHint: string | undefined, assigned?: readonly string[]): Promise<{ primaryBranchId: string; assignedBranchIds: string[]; currency: string }> {
    const allHints = Array.from(new Set([...(primaryHint ? [primaryHint.trim()] : []), ...(assigned ?? []).map((v) => v.trim())])).filter(Boolean);
    if (allHints.length === 0) throw new HrStaffBranchNotFoundException();
    const found = await this.readRepo.findActiveBranches(manager, gymId, allHints);
    if (found.length === 0) throw new HrStaffBranchNotFoundException();
    const byId = new Map(found.map((b) => [b.id, b]));
    const byName = new Map(found.map((b) => [b.name.toLowerCase(), b]));
    const resolveOne = (hint: string): (typeof found)[number] => {
      const hit = byId.get(hint) ?? byName.get(hint.toLowerCase());
      if (!hit) throw new HrStaffBranchNotFoundException();
      return hit;
    };
    const primary = resolveOne(primaryHint ? primaryHint.trim() : allHints[0]!);
    return { primaryBranchId: primary.id, assignedBranchIds: (assigned ?? []).map((v) => resolveOne(v.trim()).id), currency: primary.currency || 'INR' };
  }

  private fingerprintPayload(raw: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw)) {
      out[k] = SENSITIVE_IDEM_FIELDS.has(k) && typeof v === 'string' ? hashSensitiveForIdempotency(v) : v;
    }
    return out;
  }

  private assertAssignableStaffRole(rawRole: string): void {
    const normalized = rawRole.trim().toUpperCase();
    if (!SAFE_ADMIN_STAFF_ROLE_PATTERN.test(normalized)) {
      throw new BadRequestException({
        message: 'Staff role must be 2 to 40 alphanumeric characters.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: 'HR_STAFF.ROLE.INVALID',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    if (FORBIDDEN_ADMIN_ASSIGN_ROLES.has(normalized)) {
      throw new ForbiddenException({
        message: 'You do not have permission to assign a platform-privileged role.',
        error: ERROR_CATEGORIES.FORBIDDEN,
        errorCode: 'AUTH.ROLE.FORBIDDEN',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
  }

  private assertUuid(id: string): void {
    if (!HR_STAFF_PATTERNS.UUID.test(id)) throw new HrStaffInvalidIdException();
  }

  private detailKey(gymId: string, staffId: string): string {
    return this.redisCache.buildKey(HR_STAFF_CACHE_CONFIG.NAMESPACE, gymId, `${HR_STAFF_CACHE_CONFIG.KEY_DETAIL_PREFIX}:${staffId}`);
  }

  private async executeSafe<T>(op: string, gymId: string, requestId: string, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      const errObj = error as { code?: string; constraint?: string };
      if (errObj.code === '23505') {
        if (errObj.constraint === 'UQ_staff_email_active') throw new HrStaffDuplicateEmailException();
        if (errObj.constraint === 'UQ_staff_emp_code_active') throw new HrStaffDuplicateCodeException();
      }
      this.logger.error(`Staff ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new HrStaffMutationFailedException();
    }
  }
}
