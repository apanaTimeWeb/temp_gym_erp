// RESPONSIBILITY: Atomic orchestrator for staff create/update/soft-delete with AES-256-GCM KYC encryption & redaction (Rules 8, 53, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(redacted payload) -> UnitOfWork(TX + outbox + audit).

import { BadRequestException, ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import { MANAGER_STAFF_DIRECTORY_EVENTS } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory-events.constants';
import {
  STAFF_DIR_LIMITS,
  STAFF_DIR_MESSAGES,
  STAFF_DIR_PATTERNS,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory.constants';
import {
  generateEmployeeCode,
  isPgUniqueViolation,
  normalizeGenderDb,
  normalizePhone,
  normalizeSalaryTypeDb,
  redactKycFields,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-domain/manager-staff-directory.domain';
import {
  StaffDirDuplicateEmailException,
  StaffDirEmptyUpdateException,
  StaffDirInvalidIdException,
  StaffDirInvalidPhoneException,
  StaffDirNotFoundException,
  StaffDirOperationFailedException,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-exceptions/manager-staff-directory.exceptions';
import { toStaffWire } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-mappers/manager-staff-directory.mapper';
import { ManagerStaffDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-read.repository';
import { ManagerStaffDirectoryWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-write.repository';
import {
  ManagerStaffDirectoryAuthAccountService,
  type ProvisionedBranchStaffAccount,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-services/manager-staff-directory-auth-account.service';

import type {
  CreateStaffDto,
  UpdateStaffDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-dto/manager-staff-directory-write.dto';
import type { StaffWire } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-types/manager-staff-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const FORBIDDEN_MANAGER_ASSIGN_ROLES = new Set(['SUPERADMIN', 'SUPER_ADMIN', 'PLATFORM_ADMIN', 'ADMIN']);
const SAFE_STAFF_ROLE_PATTERN = /^[A-Z][A-Z0-9 _-]{1,39}$/;

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Coordinates staff CRUD with Rule 53 AES-256-GCM encryption and zero plaintext KYC leakage. */
@Injectable()
export class ManagerStaffDirectoryOrchestratorService {
  private readonly logger = new Logger(ManagerStaffDirectoryOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly encryption: AesEncryptionService,
    private readonly readRepo: ManagerStaffDirectoryReadRepository,
    private readonly writeRepo: ManagerStaffDirectoryWriteRepository,
    @Optional() private readonly masterDb?: MasterDataSourceProvider,
    @Optional() private readonly authAccountService?: ManagerStaffDirectoryAuthAccountService,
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
        errorCode: 'STAFF.QUOTA.EXCEEDED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
  }

  async createStaff(actor: AuthenticatedActor, dto: CreateStaffDto, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<StaffWire>>> {
    const normalizedRole = this.assertAssignableStaffRole(dto.role);
    const phone = normalizePhone(dto.phone);
    if (!phone) throw new StaffDirInvalidPhoneException();
    const { gymId, branchId, requestId } = this.ctx();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const redactedPayload = redactKycFields(dto as unknown as Record<string, unknown>);
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/hr/staff', idempotencyKey, payload: redactedPayload },
      async () => {
        try {
          await this.assertStaffQuotaAvailable(gymId);
          let provisioned: ProvisionedBranchStaffAccount | null = null;
          if (dto.temporaryPassword?.trim() && this.authAccountService) {
            provisioned = await this.authAccountService.provisionLoginAccount({
              gymId, branchId, email: dto.email, fullName: dto.name,
              roleCode: normalizedRole, password: dto.temporaryPassword.trim(), isActive: dto.isActive !== false,
            });
          }
          let data: StaffWire;
          try {
            data = await this.unitOfWork.execute(ds, async (session) => {
              const id = await this.writeRepo.insertStaffWithBranchLink(session.manager, {
                gymId, branchId, userId: provisioned?.userId ?? null, employeeCode: generateEmployeeCode(), fullName: dto.name.trim(),
                email: dto.email.trim().toLowerCase(), phone, roleCode: normalizedRole,
                gender: normalizeGenderDb(dto.gender), address: dto.address?.trim() ?? null, department: dto.department?.trim() ?? null,
                salaryMinor: dto.salary ?? 0, currency: STAFF_DIR_LIMITS.DEFAULT_CURRENCY,
                salaryType: normalizeSalaryTypeDb(dto.salaryType), paymentCycle: dto.paymentCycle ?? 'Monthly',
                status: dto.isActive === false ? 'INACTIVE' : 'ACTIVE',
                joinedDate: dto.joinDate && STAFF_DIR_PATTERNS.ISO_DATE.test(dto.joinDate.slice(0, 10)) ? dto.joinDate.slice(0, 10) : null,
                aadhaarEnc: dto.aadhaar?.trim() ? this.encryption.encrypt(dto.aadhaar.trim()) : null,
                panEnc: dto.panNumber?.trim() ? this.encryption.encrypt(dto.panNumber.trim()) : null,
                bankAccountEnc: dto.bankAccountNumber?.trim() ? this.encryption.encrypt(dto.bankAccountNumber.trim()) : null,
                upiIdEnc: dto.upiId?.trim() ? this.encryption.encrypt(dto.upiId.trim()) : null,
                bankName: dto.bankName?.trim() ?? null, ifscCode: dto.ifscCode?.trim().toUpperCase() ?? null,
                emergencyName: dto.emergencyContactName?.trim() ?? null, emergencyPhone: dto.emergencyContactPhone?.trim() ?? null,
                certifications: dto.certifications ?? [],
              });
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: MANAGER_STAFF_DIRECTORY_EVENTS.CREATED, gymId, branchId, aggregateId: id,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
                newValue: { roleCode: dto.role.trim().toUpperCase(), salaryMinor: dto.salary ?? 0, accountProvisioned: Boolean(provisioned) },
                eventPayload: { staffId: id, roleCode: dto.role.trim().toUpperCase(), accountProvisioned: Boolean(provisioned) },
              });
              const created = await this.readRepo.findStaffById(gymId, branchId, id, session.manager);
              if (!created) throw new StaffDirOperationFailedException();
              return toStaffWire(created);
            });
          } catch (tenantErr) {
            await this.authAccountService?.rollbackProvisionedAccount(provisioned);
            throw tenantErr;
          }
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: STAFF_DIR_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          return this.rethrowSafe('createStaff', error);
        }
      },
    );
  }

  async updateStaff(actor: AuthenticatedActor, id: string, dto: UpdateStaffDto, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<StaffWire>>> {
    if (!STAFF_DIR_PATTERNS.UUID.test(id)) throw new StaffDirInvalidIdException();
    const normalizedRole = dto.role !== undefined ? this.assertAssignableStaffRole(dto.role) : undefined;
    const normPhone = dto.phone !== undefined ? normalizePhone(dto.phone) : undefined;
    if (dto.phone !== undefined && !normPhone) throw new StaffDirInvalidPhoneException();
    const { gymId, branchId, requestId } = this.ctx();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const redactedPayload = { id, ...redactKycFields(dto as unknown as Record<string, unknown>) };
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/hr/staff/${id}`, idempotencyKey, payload: redactedPayload },
      async () => {
        try {
          const syncCtx: { userId: string | null; roleCode: string; nextActive?: boolean; newlyProvisioned: ProvisionedBranchStaffAccount | null } = {
            userId: null, roleCode: '', nextActive: undefined, newlyProvisioned: null,
          };
          let data: StaffWire;
          try {
            data = await this.unitOfWork.execute(ds, async (session) => {
              const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
              if (!locked) throw new StaffDirNotFoundException();
              const patch: Record<string, unknown> = {};
              if (dto.name !== undefined) patch.full_name = dto.name.trim();
              if (dto.email !== undefined) patch.email = dto.email.trim().toLowerCase();
              if (normPhone !== undefined) patch.phone = normPhone;
              if (normalizedRole !== undefined) patch.role_code = normalizedRole;
              if (dto.gender !== undefined) patch.gender = normalizeGenderDb(dto.gender);
              if (dto.address !== undefined) patch.address = dto.address.trim();
              if (dto.department !== undefined) patch.department = dto.department.trim();
              if (dto.salary !== undefined) patch.salary_minor = dto.salary;
              if (dto.salaryType !== undefined) patch.salary_type = normalizeSalaryTypeDb(dto.salaryType);
              if (dto.paymentCycle !== undefined) patch.payment_cycle = dto.paymentCycle;
              if (dto.isActive !== undefined) patch.status = dto.isActive ? 'ACTIVE' : 'INACTIVE';
              if (dto.bankName !== undefined) patch.bank_name = dto.bankName.trim();
              if (dto.ifscCode !== undefined) patch.ifsc_code = dto.ifscCode.trim().toUpperCase();
              if (dto.emergencyContactName !== undefined) patch.emergency_contact_name = dto.emergencyContactName.trim();
              if (dto.emergencyContactPhone !== undefined) patch.emergency_contact_phone = dto.emergencyContactPhone.trim();
              if (dto.certifications !== undefined) patch.certifications = JSON.stringify(dto.certifications);
              if (dto.aadhaar?.trim()) patch.aadhaar_encrypted = this.encryption.encrypt(dto.aadhaar.trim());
              if (dto.panNumber?.trim()) patch.pan_encrypted = this.encryption.encrypt(dto.panNumber.trim());
              if (dto.bankAccountNumber?.trim()) patch.bank_account_encrypted = this.encryption.encrypt(dto.bankAccountNumber.trim());
              if (dto.upiId?.trim()) patch.upi_id_encrypted = this.encryption.encrypt(dto.upiId.trim());
              const nextPassword = dto.temporaryPassword?.trim();
              const currentRow = await this.readRepo.findStaffById(gymId, branchId, id, session.manager);
              const effectiveRole = normalizedRole ?? currentRow?.role_code ?? '';
              if (!locked.user_id && nextPassword && this.authAccountService) {
                const provisionedAccount = await this.authAccountService.provisionLoginAccount({
                  gymId, branchId, email: dto.email ?? currentRow?.email ?? '', fullName: dto.name ?? locked.full_name,
                  roleCode: effectiveRole, password: nextPassword, isActive: dto.isActive ?? locked.status === 'ACTIVE',
                });
                syncCtx.newlyProvisioned = provisionedAccount;
                if (provisionedAccount) patch.user_id = provisionedAccount.userId;
              }
              if (Object.keys(patch).length === 0 && !nextPassword) throw new StaffDirEmptyUpdateException();
              if (Object.keys(patch).length > 0) {
                const ok = await this.writeRepo.updateStaffFields(session.manager, gymId, branchId, id, patch);
                if (!ok) throw new StaffDirNotFoundException();
              }
              syncCtx.userId = locked.user_id;
              syncCtx.roleCode = effectiveRole;
              syncCtx.nextActive = dto.isActive;
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: MANAGER_STAFF_DIRECTORY_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { status: locked.status }, newValue: { updatedFields: Object.keys(patch) },
                eventPayload: { staffId: id, updatedFieldCount: Object.keys(patch).length },
              });
              const updated = await this.readRepo.findStaffById(gymId, branchId, id, session.manager);
              if (!updated) throw new StaffDirNotFoundException();
              return toStaffWire(updated);
            });
          } catch (tenantErr) {
            await this.authAccountService?.rollbackProvisionedAccount(syncCtx.newlyProvisioned);
            throw tenantErr;
          }
          if (syncCtx.userId && this.authAccountService) {
            await this.authAccountService.syncMembershipOnUpdate({
              userId: syncCtx.userId, gymId,
              roleCode: normalizedRole !== undefined ? syncCtx.roleCode : undefined,
              isActive: syncCtx.nextActive,
              temporaryPassword: dto.temporaryPassword?.trim() || undefined,
            });
          }
          return { statusCode: HttpStatus.OK, body: { success: true, message: STAFF_DIR_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          return this.rethrowSafe('updateStaff', error);
        }
      },
    );
  }

  async deleteStaff(actor: AuthenticatedActor, id: string, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<{ id: string }>>> {
    if (!STAFF_DIR_PATTERNS.UUID.test(id)) throw new StaffDirInvalidIdException();
    const { gymId, branchId, requestId } = this.ctx();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/hr/staff/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          let deletedUserId: string | null = null;
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new StaffDirNotFoundException();
            if (locked.user_id && locked.user_id === actor.userId) {
              throw new ConflictException({
                message: 'You cannot delete your own linked staff profile.',
                error: 'CONFLICT',
                errorCode: 'STAFF.DIRECTORY.SELF_DELETE_FORBIDDEN',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            const ok = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, id);
            if (!ok) throw new StaffDirNotFoundException();
            deletedUserId = locked.user_id;
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_STAFF_DIRECTORY_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status }, newValue: { deleted: true }, eventPayload: { staffId: id },
            });
          });
          if (deletedUserId && this.authAccountService) {
            await this.authAccountService.deactivateMembership(gymId, deletedUserId);
          }
          return { statusCode: HttpStatus.OK, body: { success: true, message: STAFF_DIR_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          return this.rethrowSafe('deleteStaff', error);
        }
      },
    );
  }

  private assertAssignableStaffRole(rawRole: string): string {
    const normalized = rawRole.trim().toUpperCase();
    if (!SAFE_STAFF_ROLE_PATTERN.test(normalized)) {
      throw new BadRequestException({
        message: 'Staff role must be 2 to 40 alphanumeric characters.',
        error: 'VALIDATION_ERROR',
        errorCode: 'STAFF.DIRECTORY.INVALID_ROLE',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    if (FORBIDDEN_MANAGER_ASSIGN_ROLES.has(normalized)) {
      throw new ForbiddenException({
        message: 'You do not have permission to assign this privileged role.',
        error: 'FORBIDDEN',
        errorCode: 'AUTH.ROLE.FORBIDDEN',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
    return normalized;
  }

  private ctx(): { gymId: string; branchId: string; requestId: string } {
    return { gymId: this.tenantContext.getGymId(), branchId: this.tenantContext.getBranchId(), requestId: this.tenantContext.getRequestId() };
  }

  private rethrowSafe(op: string, error: unknown): never {
    if (error instanceof HttpException) throw error;
    if (isPgUniqueViolation(error)) throw new StaffDirDuplicateEmailException();
    this.logger.error(`[staff-directory:${op}] requestId=${this.tenantContext.getRequestId()}`, error instanceof Error ? error.stack : undefined);
    throw new StaffDirOperationFailedException();
  }
}
