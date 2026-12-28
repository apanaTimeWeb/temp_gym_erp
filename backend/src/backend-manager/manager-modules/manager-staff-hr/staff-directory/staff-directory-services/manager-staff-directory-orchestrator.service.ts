// RESPONSIBILITY: Atomic orchestrator for staff create/update/soft-delete with AES-256-GCM KYC encryption & redaction (Rules 8, 53, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(redacted payload) -> UnitOfWork(TX + outbox + audit).

import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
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
  StaffDirInvalidIdException,
  StaffDirInvalidPhoneException,
  StaffDirNotFoundException,
  StaffDirOperationFailedException,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-exceptions/manager-staff-directory.exceptions';
import { toStaffWire } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-mappers/manager-staff-directory.mapper';
import { ManagerStaffDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-read.repository';
import { ManagerStaffDirectoryWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-write.repository';

import type {
  CreateStaffDto,
  UpdateStaffDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-dto/manager-staff-directory-write.dto';
import type { StaffWire } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-types/manager-staff-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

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
  ) {}

  async createStaff(actor: AuthenticatedActor, dto: CreateStaffDto, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<StaffWire>>> {
    const phone = normalizePhone(dto.phone);
    if (!phone) throw new StaffDirInvalidPhoneException();
    const { gymId, branchId, requestId } = this.ctx();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const redactedPayload = redactKycFields(dto as unknown as Record<string, unknown>);
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/hr/staff', idempotencyKey, payload: redactedPayload },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const id = await this.writeRepo.insertStaffWithBranchLink(session.manager, {
              gymId, branchId, employeeCode: generateEmployeeCode(), fullName: dto.name.trim(),
              email: dto.email.trim().toLowerCase(), phone, roleCode: dto.role.trim().toUpperCase(),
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
              newValue: { roleCode: dto.role.trim().toUpperCase(), salaryMinor: dto.salary ?? 0 },
              eventPayload: { staffId: id, roleCode: dto.role.trim().toUpperCase() },
            });
            const created = await this.readRepo.findStaffById(gymId, branchId, id, session.manager);
            if (!created) throw new StaffDirOperationFailedException();
            return toStaffWire(created);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: STAFF_DIR_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          return this.rethrowSafe('createStaff', error);
        }
      },
    );
  }

  async updateStaff(actor: AuthenticatedActor, id: string, dto: UpdateStaffDto, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<StaffWire>>> {
    if (!STAFF_DIR_PATTERNS.UUID.test(id)) throw new StaffDirInvalidIdException();
    const normPhone = dto.phone !== undefined ? normalizePhone(dto.phone) : undefined;
    if (dto.phone !== undefined && !normPhone) throw new StaffDirInvalidPhoneException();
    const { gymId, branchId, requestId } = this.ctx();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const redactedPayload = { id, ...redactKycFields(dto as unknown as Record<string, unknown>) };
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/hr/staff/${id}`, idempotencyKey, payload: redactedPayload },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new StaffDirNotFoundException();
            const patch: Record<string, unknown> = {};
            if (dto.name !== undefined) patch.full_name = dto.name.trim();
            if (dto.email !== undefined) patch.email = dto.email.trim().toLowerCase();
            if (normPhone !== undefined) patch.phone = normPhone;
            if (dto.role !== undefined) patch.role_code = dto.role.trim().toUpperCase();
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
            const ok = await this.writeRepo.updateStaffFields(session.manager, gymId, branchId, id, patch);
            if (!ok) throw new StaffDirNotFoundException();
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
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new StaffDirNotFoundException();
            const ok = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, id);
            if (!ok) throw new StaffDirNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_STAFF_DIRECTORY_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status }, newValue: { deleted: true }, eventPayload: { staffId: id },
            });
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: STAFF_DIR_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          return this.rethrowSafe('deleteStaff', error);
        }
      },
    );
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
