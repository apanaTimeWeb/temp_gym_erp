// RESPONSIBILITY: Transactional orchestrator handling self check-in, manual attendance create, and self check-out with Rule 103 idempotency (Rules 8A.1, 22, 30, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService.executeOnce -> UnitOfWork(TENANT_DB) -> WriteRepo -> ApiSuccess.

import { ConflictException, HttpStatus, Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_ATTENDANCE_ENDPOINTS,
  TRAINER_ATTENDANCE_EVENTS,
  TRAINER_ATTENDANCE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';
import {
  assertCivilDate,
  assertValidTimeRange,
  formatCivilDate,
  getTenantLocalDate,
  parseAttendanceTimestamp,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-domain/trainer-operations-trainer-attendance.domain';
import {
  TrainerAttendanceAlreadyCheckedInException,
  TrainerAttendanceAlreadyCheckedOutException,
  TrainerAttendanceForbiddenScopeException,
  TrainerAttendanceInvalidPayloadException,
  TrainerAttendanceMemberNotAssignedException,
  TrainerAttendanceMemberNotFoundException,
  TrainerAttendanceOpenRecordMissingException,
  TrainerAttendanceStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-exceptions/trainer-operations-trainer-attendance.exceptions';
import { mapAttendanceRowToWire } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-mappers/trainer-operations-trainer-attendance.mapper';
import { TrainerAttendanceReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-repositories/trainer-operations-trainer-attendance-read.repository';
import { TrainerAttendanceWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-repositories/trainer-operations-trainer-attendance-write.repository';

import type {
  CheckOutTrainerAttendanceDto,
  CreateTrainerAttendanceDto,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-dto/trainer-operations-trainer-attendance-write.dto';
import type {
  RawAttendanceStaffRow,
  TrainerAttendanceCommandEnvelope,
  TrainerAttendanceCommandOutcome,
  TrainerAttendanceRecordWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as { code?: unknown; driverError?: { code?: unknown } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
}

function toDateOrNull(value: string | Date | null): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Coordinates idempotent TENANT_DB writes for trainer self check-in, manual record creation, and self check-out. */
@Injectable()
export class TrainerAttendanceOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: TrainerAttendanceReadRepository,
    private readonly writeRepo: TrainerAttendanceWriteRepository,
  ) {}

  /** Dual-intent POST handler: self check-in returns data=null; manual create returns mapped record. */
  async createAttendance(
    actor: AuthenticatedActor,
    dto: CreateTrainerAttendanceDto,
    idempotencyKey?: string,
  ): Promise<TrainerAttendanceCommandOutcome<TrainerAttendanceRecordWire | null>> {
    const gymId = this.tenantContext.getGymId();
    const branchIdFromJwt = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<TrainerAttendanceCommandEnvelope<TrainerAttendanceRecordWire | null>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_ATTENDANCE_ENDPOINTS.CREATE, idempotencyKey, payload: dto },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerAttendanceStaffMissingException();
        if (dto.isSelfCheckIn) {
          return this.runSelfCheckIn(dataSource, actor, gymId, branchIdFromJwt, requestId, staff, dto);
        }
        return this.runManualCreate(dataSource, actor, gymId, branchIdFromJwt, requestId, staff, dto);
      },
    );
  }

  private async runSelfCheckIn(
    dataSource: Awaited<ReturnType<TenantDataSourceManagerService['getCurrentTenantDataSource']>>,
    actor: AuthenticatedActor,
    gymId: string,
    branchIdFromJwt: string | null,
    requestId: string,
    staff: RawAttendanceStaffRow,
    dto: CreateTrainerAttendanceDto,
  ): Promise<{ statusCode: number; body: TrainerAttendanceCommandEnvelope<null> }> {
    if (!dto.staffId) throw new TrainerAttendanceInvalidPayloadException('staffId is required for self check-in.');
    if (dto.staffId !== staff.id && dto.staffId !== actor.userId) throw new TrainerAttendanceForbiddenScopeException();
    const now = new Date();
    const today = getTenantLocalDate(now, staff.branch_timezone);
    const existing = await this.readRepo.findLatestStaffAttendance(gymId, staff.id, today);
    if (existing) throw new TrainerAttendanceAlreadyCheckedInException();
    const branchId = branchIdFromJwt ?? staff.primary_branch_id;
    try {
      await this.unitOfWork.execute(dataSource, async (session) => {
        const inserted = await this.writeRepo.insertAttendanceRecord(session.manager, {
          gymId,
          branchId,
          subjectType: 'STAFF',
          subjectId: staff.id,
          attendanceDate: today,
          checkInAt: now,
          checkOutAt: null,
          checkInMethod: 'MANUAL',
          trainerId: null,
          staffRoleLabel: staff.role_code,
          adminNotes: dto.notes ?? null,
        });
        await this.writeRepo.recordEventAndAudit(session.manager, {
          eventName: TRAINER_ATTENDANCE_EVENTS.STAFF_CHECKED_IN,
          entityId: inserted.id,
          gymId,
          branchId,
          actorId: actor.userId,
          correlationId: requestId,
          payload: { attendanceId: inserted.id, staffId: staff.id, attendanceDate: today, subjectType: 'STAFF' },
        });
      });
    } catch (err) {
      if (isPgUniqueViolation(err)) throw new TrainerAttendanceAlreadyCheckedInException();
      throw err;
    }
    return {
      statusCode: HttpStatus.CREATED,
      body: { success: true, message: TRAINER_ATTENDANCE_MESSAGES.SELF_CHECKIN_CREATED, data: null, requestId },
    };
  }

  private async runManualCreate(
    dataSource: Awaited<ReturnType<TenantDataSourceManagerService['getCurrentTenantDataSource']>>,
    actor: AuthenticatedActor,
    gymId: string,
    branchIdFromJwt: string | null,
    requestId: string,
    staff: RawAttendanceStaffRow,
    dto: CreateTrainerAttendanceDto,
  ): Promise<{ statusCode: number; body: TrainerAttendanceCommandEnvelope<TrainerAttendanceRecordWire> }> {
    const subjectType = dto.type;
    if (!subjectType) throw new TrainerAttendanceInvalidPayloadException('type is required when not self checking in.');
    if (!dto.date) throw new TrainerAttendanceInvalidPayloadException('date is required for manual attendance.');
    const attendanceDate = assertCivilDate(dto.date);
    const today = getTenantLocalDate(new Date(), staff.branch_timezone);
    if (attendanceDate > today) {
      throw new TrainerAttendanceInvalidPayloadException('Attendance date cannot be in the future.');
    }
    const checkInAt = parseAttendanceTimestamp(dto.checkIn, attendanceDate, new Date()) ?? new Date();
    const checkOutAt = parseAttendanceTimestamp(dto.checkOut, attendanceDate, null);
    assertValidTimeRange(checkInAt, checkOutAt);

    let branchId = branchIdFromJwt ?? staff.primary_branch_id;
    let subjectId: string;
    let memberMeta: { name: string; phone: string } | null = null;
    if (subjectType === 'STAFF') {
      if (!dto.staffId) throw new TrainerAttendanceInvalidPayloadException('staffId is required for STAFF attendance.');
      if (dto.staffId !== staff.id && dto.staffId !== actor.userId) throw new TrainerAttendanceForbiddenScopeException();
      subjectId = staff.id;
    } else {
      if (!dto.memberId) throw new TrainerAttendanceInvalidPayloadException('memberId is required for MEMBER attendance.');
      const member = await this.readRepo.findMemberForAttendance(gymId, branchIdFromJwt, staff.id, dto.memberId);
      if (!member) throw new TrainerAttendanceMemberNotFoundException();
      if (member.status === 'BLACKLISTED' || member.is_blacklisted) {
        throw new ConflictException({
          message: 'Blacklisted members cannot check in.',
          error: 'CONFLICT',
          errorCode: 'TRAINER_ATTENDANCE.MEMBER.BLACKLISTED',
          statusCode: HttpStatus.CONFLICT,
        });
      }
      if (!member.is_assigned) throw new TrainerAttendanceMemberNotAssignedException();
      subjectId = member.id;
      branchId = member.branch_id;
      memberMeta = { name: member.full_name, phone: member.phone };
    }

    let wire: TrainerAttendanceRecordWire;
    try {
      wire = await this.unitOfWork.execute(dataSource, async (session) => {
        const inserted = await this.writeRepo.insertAttendanceRecord(session.manager, {
          gymId,
          branchId,
          subjectType,
          subjectId,
          attendanceDate,
          checkInAt,
          checkOutAt,
          checkInMethod: 'MANUAL',
          trainerId: subjectType === 'MEMBER' ? staff.id : null,
          staffRoleLabel: subjectType === 'STAFF' ? staff.role_code : null,
          adminNotes: dto.notes ?? null,
        });
        await this.writeRepo.recordEventAndAudit(session.manager, {
          eventName: TRAINER_ATTENDANCE_EVENTS.RECORD_CREATED,
          entityId: inserted.id,
          gymId,
          branchId,
          actorId: actor.userId,
          correlationId: requestId,
          payload: { attendanceId: inserted.id, subjectType, subjectId, attendanceDate },
        });
        return mapAttendanceRowToWire({
          ...inserted,
          member_name: memberMeta?.name ?? null,
          member_phone: memberMeta?.phone ?? null,
          staff_name: subjectType === 'STAFF' ? staff.full_name : null,
          staff_phone: subjectType === 'STAFF' ? staff.phone : null,
        });
      });
    } catch (err) {
      if (isPgUniqueViolation(err)) throw new TrainerAttendanceAlreadyCheckedInException();
      throw err;
    }
    return {
      statusCode: HttpStatus.CREATED,
      body: { success: true, message: TRAINER_ATTENDANCE_MESSAGES.RECORD_CREATED, data: wire, requestId },
    };
  }

  /** Checks out the authenticated trainer's open attendance row with 404 vs 409 state disambiguation. */
  async checkOutSelf(
    actor: AuthenticatedActor,
    staffId: string,
    dto: CheckOutTrainerAttendanceDto,
    idempotencyKey?: string,
  ): Promise<TrainerAttendanceCommandOutcome<null>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<TrainerAttendanceCommandEnvelope<null>>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: `${TRAINER_ATTENDANCE_ENDPOINTS.CHECKOUT}:${staffId}`,
        idempotencyKey,
        payload: { staffId, ...dto },
      },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerAttendanceStaffMissingException();
        if (staffId !== staff.id && staffId !== actor.userId) throw new TrainerAttendanceForbiddenScopeException();
        const openRow = await this.readRepo.findOpenStaffAttendance(gymId, staff.id);
        if (!openRow) {
          const today = getTenantLocalDate(new Date(), staff.branch_timezone);
          const todayRow = await this.readRepo.findLatestStaffAttendance(gymId, staff.id, today);
          if (todayRow?.check_out_at) throw new TrainerAttendanceAlreadyCheckedOutException();
          throw new TrainerAttendanceOpenRecordMissingException();
        }
        const checkInAt = toDateOrNull(openRow.check_in_at);
        const civilDate = formatCivilDate(openRow.attendance_date);
        const checkOutAt = parseAttendanceTimestamp(dto.checkOutTime, civilDate, new Date()) ?? new Date();
        assertValidTimeRange(checkInAt, checkOutAt);
        await this.unitOfWork.execute(dataSource, async (session) => {
          const updated = await this.writeRepo.checkOutOpenStaffRecord(session.manager, gymId, openRow.id, staff.id, checkOutAt);
          if (!updated) throw new TrainerAttendanceAlreadyCheckedOutException();
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_ATTENDANCE_EVENTS.STAFF_CHECKED_OUT,
            entityId: openRow.id,
            gymId,
            branchId: openRow.branch_id,
            actorId: actor.userId,
            correlationId: requestId,
            payload: { attendanceId: openRow.id, staffId: staff.id, checkOutAt: checkOutAt.toISOString() },
          });
        });
        return {
          statusCode: HttpStatus.OK,
          body: { success: true, message: TRAINER_ATTENDANCE_MESSAGES.CHECKOUT_RECORDED, data: null, requestId },
        };
      },
    );
  }
}
