// RESPONSIBILITY: Orchestrates idempotent member CRUD, renewal, payments, and diet/workout assignments (Rules 8A.1, 46, 53, 103, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> AesEncryption -> UnitOfWork -> WriteRepo/AssignmentsRepo.

import { HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';
import { normalizeEmail, normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  MANAGER_MEMBERS_ENDPOINTS,
  MANAGER_MEMBERS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';
import {
  addCivilDays,
  computePlanChargeMinor,
  isValidMemberCivilDate,
  mapFeMemberStatusToDb,
  normalizePaymentMethod,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain';
import {
  MembersDirectoryConstraintException,
  MembersDirectoryDuplicateException,
  MembersDirectoryEmptyUpdateException,
  MembersDirectoryInvalidDateRangeException,
  MembersDirectoryPlanNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions';
import { mapPaymentRowToWire } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory.mapper';
import { ManagerMembersDirectoryAssignmentsRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-assignments.repository';
import { ManagerMembersDirectoryLookupsRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-lookups.repository';
import { ManagerMembersDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-read.repository';
import { ManagerMembersDirectoryWriteRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-write.repository';
import { ManagerMembersDirectoryQueryService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-query.service';

import type {
  AssignDietPlanDto,
  AssignWorkoutPlanDto,
  CreateMemberPaymentDto,
  RenewMemberDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-actions.dto';
import type {
  CreateManagerMemberDto,
  UpdateManagerMemberDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-create.dto';
import type {
  MemberCommandResult,
  MemberWireData,
  PaymentSnapshotWire,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

function readPgCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const obj = error as { code?: unknown; driverError?: { code?: unknown } };
  return typeof obj.code === 'string' ? obj.code : typeof obj.driverError?.code === 'string' ? obj.driverError.code : undefined;
}

/** Orchestrator owning all 7 idempotent member directory mutations with Rule 53 Aadhaar encryption. */
@Injectable()
export class ManagerMembersDirectoryOrchestratorService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly aes: AesEncryptionService,
    private readonly readRepo: ManagerMembersDirectoryReadRepository,
    private readonly lookupsRepo: ManagerMembersDirectoryLookupsRepository,
    private readonly writeRepo: ManagerMembersDirectoryWriteRepository,
    private readonly assignRepo: ManagerMembersDirectoryAssignmentsRepository,
    private readonly queryService: ManagerMembersDirectoryQueryService,
  ) {}

  private assertCivilDatesValid(dates: Array<string | undefined>): void {
    for (const dateVal of dates) {
      if (dateVal && !isValidMemberCivilDate(dateVal)) {
        throw new MembersDirectoryInvalidDateRangeException();
      }
    }
  }

  async createMember(actor: AuthenticatedActor, dto: CreateManagerMemberDto, key?: string): Promise<MemberCommandResult<MemberWireData>> {
    this.assertCivilDatesValid([dto.joinDate, dto.dateOfBirth, dto.freezeUntil]);
    const scope = this.buildScope(actor);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const safePayload = { ...dto, ...(dto.aadhaar ? { aadhaar: '[REDACTED]' } : {}) };
    const outcome = await this.idempotency.executeOnce<{ memberId: string }>(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${scope.gymId}:${scope.branchId}`, endpoint: MANAGER_MEMBERS_ENDPOINTS.CREATE, idempotencyKey: key, payload: safePayload },
      async () => {
        const tz = await this.readRepo.findBusinessTimezone(scope.gymId);
        const startDate = dto.joinDate ?? formatDateInTimezone(new Date(), tz);
        const plan = dto.planId ? await this.lookupsRepo.findPlanById(scope.gymId, dto.planId) : null;
        if (dto.planId && !plan) throw new MembersDirectoryPlanNotFoundException();
        const pricing = plan ? computePlanChargeMinor(plan, dto.billingCycle ?? 'MONTHLY', dto.customDays) : { totalMinor: 0, durationDays: 30 };
        const paidMinor = dto.paidAmount ?? 0;
        const memberId = await this.runWithPgMapping(() =>
          this.unitOfWork.execute(ds, (s) => this.writeRepo.createMember(s.manager, {
            ...scope,
            memberCode: `MEM-${generateUuidV4().slice(0, 8).toUpperCase()}`,
            fullName: sanitizePlainText(dto.name),
            email: dto.email ? normalizeEmail(dto.email) : null,
            phone: normalizePhone(dto.phone),
            gender: dto.gender ?? null,
            dateOfBirth: dto.dateOfBirth ?? null,
            address: dto.address ? sanitizePlainText(dto.address) : null,
            aadhaarEncrypted: dto.aadhaar ? this.aes.encrypt(dto.aadhaar) : null,
            medicalHistory: dto.medicalHistory ? sanitizePlainText(dto.medicalHistory) : null,
            joinedDate: startDate,
            status: dto.status ? mapFeMemberStatusToDb(dto.status) : 'ACTIVE',
            paidMinor,
            dueMinor: Math.max(0, pricing.totalMinor - paidMinor),
            planId: plan?.id ?? null,
            startDate,
            endDate: addCivilDays(startDate, pricing.durationDays),
            totalMinor: pricing.totalMinor,
            paymentMethod: normalizePaymentMethod(dto.paymentMethod),
          })),
        );
        return { statusCode: HttpStatus.CREATED, body: { memberId } };
      },
    );
    const data = await this.queryService.getMemberById(outcome.body.memberId);
    return { replayed: outcome.replayed, statusCode: outcome.statusCode, body: { success: true, message: MANAGER_MEMBERS_MESSAGES.CREATED, data, requestId: scope.correlationId } };
  }

  async updateMember(actor: AuthenticatedActor, id: string, dto: UpdateManagerMemberDto, key?: string): Promise<MemberCommandResult<MemberWireData>> {
    this.assertCivilDatesValid([dto.joinDate, dto.dateOfBirth, dto.freezeUntil]);
    const scope = this.buildScope(actor);
    const fields = this.buildUpdateFields(dto);
    if (Object.keys(fields).length === 0) throw new MembersDirectoryEmptyUpdateException();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const safePayload = { id, ...dto, ...(dto.aadhaar ? { aadhaar: '[REDACTED]' } : {}) };
    const outcome = await this.idempotency.executeOnce<{ memberId: string }>(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${scope.gymId}:${scope.branchId}`, endpoint: MANAGER_MEMBERS_ENDPOINTS.UPDATE, idempotencyKey: key, payload: safePayload },
      async () => {
        await this.runWithPgMapping(() => this.unitOfWork.execute(ds, (s) => this.writeRepo.updateMember(s.manager, scope, id, fields)));
        return { statusCode: HttpStatus.OK, body: { memberId: id } };
      },
    );
    const data = await this.queryService.getMemberById(outcome.body.memberId);
    return { replayed: outcome.replayed, statusCode: HttpStatus.OK, body: { success: true, message: MANAGER_MEMBERS_MESSAGES.UPDATED, data, requestId: scope.correlationId } };
  }

  async deleteMember(actor: AuthenticatedActor, id: string, key?: string): Promise<MemberCommandResult<{ id: string }>> {
    const scope = this.buildScope(actor);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${scope.gymId}:${scope.branchId}`, endpoint: MANAGER_MEMBERS_ENDPOINTS.DELETE, idempotencyKey: key, payload: { id } },
      async () => {
        await this.unitOfWork.execute(ds, (s) => this.writeRepo.softDeleteMember(s.manager, scope, id));
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: MANAGER_MEMBERS_MESSAGES.DELETED, data: { id }, requestId: scope.correlationId } };
      },
    );
  }

  async renewMember(actor: AuthenticatedActor, id: string, dto: RenewMemberDto, key?: string): Promise<MemberCommandResult<MemberWireData>> {
    this.assertCivilDatesValid([dto.newExpiryDate]);
    const scope = this.buildScope(actor);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const outcome = await this.idempotency.executeOnce<{ memberId: string }>(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${scope.gymId}:${scope.branchId}`, endpoint: MANAGER_MEMBERS_ENDPOINTS.RENEW, idempotencyKey: key, payload: { id, ...dto } },
      async () => {
        const plan = await this.lookupsRepo.findPlanById(scope.gymId, dto.planId);
        if (!plan) throw new MembersDirectoryPlanNotFoundException();
        const tz = await this.readRepo.findBusinessTimezone(scope.gymId);
        const startDate = formatDateInTimezone(new Date(), tz);
        const pricing = computePlanChargeMinor(plan, dto.billingCycle, dto.customDays);
        const endDate = dto.newExpiryDate ?? addCivilDays(startDate, pricing.durationDays);
        await this.unitOfWork.execute(ds, (s) => this.writeRepo.renewMember(s.manager, scope, {
          memberId: id, planId: plan.id, totalMinor: pricing.totalMinor, paidMinor: dto.amountPaid,
          paymentMethod: normalizePaymentMethod(dto.paymentMethod), startDate, endDate,
        }));
        return { statusCode: HttpStatus.OK, body: { memberId: id } };
      },
    );
    const data = await this.queryService.getMemberById(outcome.body.memberId);
    return { replayed: outcome.replayed, statusCode: HttpStatus.OK, body: { success: true, message: MANAGER_MEMBERS_MESSAGES.RENEWED, data, requestId: scope.correlationId } };
  }

  async recordPayment(actor: AuthenticatedActor, id: string, dto: CreateMemberPaymentDto, key?: string): Promise<MemberCommandResult<PaymentSnapshotWire>> {
    const scope = this.buildScope(actor);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${scope.gymId}:${scope.branchId}`, endpoint: MANAGER_MEMBERS_ENDPOINTS.PAYMENT, idempotencyKey: key, payload: { id, ...dto } },
      async () => {
        const row = await this.unitOfWork.execute(ds, (s) => this.assignRepo.recordPayment(s.manager, scope, {
          memberId: id, amountMinor: dto.amount, method: normalizePaymentMethod(dto.method),
          notes: dto.notes ? sanitizePlainText(dto.notes) : null,
        }));
        return { statusCode: HttpStatus.CREATED, body: { success: true as const, message: MANAGER_MEMBERS_MESSAGES.PAYMENT_RECORDED, data: mapPaymentRowToWire(row), requestId: scope.correlationId } };
      },
    );
  }

  async assignDietPlan(actor: AuthenticatedActor, id: string, dto: AssignDietPlanDto, key?: string): Promise<MemberCommandResult<{ success: boolean }>> {
    const scope = this.buildScope(actor);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${scope.gymId}:${scope.branchId}`, endpoint: MANAGER_MEMBERS_ENDPOINTS.DIET, idempotencyKey: key, payload: { id, ...dto } },
      async () => {
        const startDate = formatDateInTimezone(new Date(), await this.readRepo.findBusinessTimezone(scope.gymId));
        await this.unitOfWork.execute(ds, (s) => this.assignRepo.assignDietPlan(s.manager, scope, id, dto.dietPlanId, startDate));
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: MANAGER_MEMBERS_MESSAGES.DIET_ASSIGNED, data: { success: true }, requestId: scope.correlationId } };
      },
    );
  }

  async assignWorkoutPlan(actor: AuthenticatedActor, id: string, dto: AssignWorkoutPlanDto, key?: string): Promise<MemberCommandResult<{ success: boolean }>> {
    const scope = this.buildScope(actor);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${scope.gymId}:${scope.branchId}`, endpoint: MANAGER_MEMBERS_ENDPOINTS.WORKOUT, idempotencyKey: key, payload: { id, ...dto } },
      async () => {
        const startDate = formatDateInTimezone(new Date(), await this.readRepo.findBusinessTimezone(scope.gymId));
        await this.unitOfWork.execute(ds, (s) => this.assignRepo.assignWorkoutPlan(s.manager, scope, id, dto.workoutId, startDate));
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: MANAGER_MEMBERS_MESSAGES.WORKOUT_ASSIGNED, data: { success: true }, requestId: scope.correlationId } };
      },
    );
  }

  private buildScope(actor: AuthenticatedActor): { gymId: string; branchId: string; actorId: string; correlationId: string; ipAddress: string | null } {
    return {
      gymId: this.tenantContext.getGymId(),
      branchId: this.tenantContext.getBranchId(),
      actorId: actor.userId,
      correlationId: this.tenantContext.getRequestId(),
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
  }

  private buildUpdateFields(dto: UpdateManagerMemberDto): Record<string, unknown> {
    const fields: Record<string, unknown> = {};
    if (dto.name !== undefined) fields.full_name = sanitizePlainText(dto.name);
    if (dto.email !== undefined) fields.email = dto.email ? normalizeEmail(dto.email) : null;
    if (dto.phone !== undefined) fields.phone = normalizePhone(dto.phone);
    if (dto.gender !== undefined) fields.gender = dto.gender;
    if (dto.address !== undefined) fields.address = dto.address ? sanitizePlainText(dto.address) : null;
    if (dto.aadhaar !== undefined) fields.aadhaar_encrypted = dto.aadhaar ? this.aes.encrypt(dto.aadhaar) : null;
    if (dto.medicalHistory !== undefined) fields.medical_history = dto.medicalHistory ? sanitizePlainText(dto.medicalHistory) : null;
    if (dto.dateOfBirth !== undefined) fields.date_of_birth = dto.dateOfBirth;
    if (dto.status !== undefined) fields.status = mapFeMemberStatusToDb(dto.status);
    return fields;
  }

  private async runWithPgMapping<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      const code = readPgCode(error);
      if (code === '23505') throw new MembersDirectoryDuplicateException();
      if (code === '23514') throw new MembersDirectoryConstraintException();
      throw error;
    }
  }
}
