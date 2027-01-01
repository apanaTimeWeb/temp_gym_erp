// RESPONSIBILITY: Transactional orchestrator handling MEMBER attendance marking and check-out with Rule 103 idempotency (Rules 8A.1, 22, 30, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService.executeOnce -> UnitOfWork(TENANT_DB) -> WriteRepo -> ApiSuccess.

import { BadRequestException, ConflictException, HttpStatus, Injectable } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  MEMBER_ATTENDANCE_ENDPOINTS,
  MEMBER_ATTENDANCE_EVENTS,
  MEMBER_ATTENDANCE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';
import {
  assertMemberAttendanceDate,
  assertMemberAttendanceTimeRange,
  formatMemberAttendanceDate,
  parseMemberAttendanceTimestamp,
  toDbSessionType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-domain/trainer-operations-member-attendance.domain';
import {
  MemberAttendanceAlreadyCheckedOutException,
  MemberAttendanceAlreadyRecordedException,
  MemberAttendanceForbiddenRecordException,
  MemberAttendanceMemberNotAssignedException,
  MemberAttendanceMemberNotFoundException,
  MemberAttendanceRecordNotFoundException,
  MemberAttendanceStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-exceptions/trainer-operations-member-attendance.exceptions';
import { mapMemberAttendanceRowToWire } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-mappers/trainer-operations-member-attendance.mapper';
import { MemberAttendanceReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-repositories/trainer-operations-member-attendance-read.repository';
import { MemberAttendanceWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-repositories/trainer-operations-member-attendance-write.repository';

import type {
  CheckOutMemberAttendanceDto,
  CreateMemberAttendanceDto,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-dto/trainer-operations-member-attendance-write.dto';
import type {
  MemberAttendanceCommandEnvelope,
  MemberAttendanceCommandOutcome,
  MemberAttendanceRecordWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';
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

/** Coordinates idempotent TENANT_DB writes for PT-assigned member attendance marking & check-out. */
@Injectable()
export class MemberAttendanceOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: MemberAttendanceReadRepository,
    private readonly writeRepo: MemberAttendanceWriteRepository,
  ) {}

  /** Records a new MEMBER attendance entry after verifying member existence and PT assignment ownership. */
  async markMemberAttendance(
    actor: AuthenticatedActor,
    dto: CreateMemberAttendanceDto,
    idempotencyKey?: string,
  ): Promise<MemberAttendanceCommandOutcome<MemberAttendanceRecordWire>> {
    const gymId = this.tenantContext.getGymId();
    const branchIdFromJwt = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<MemberAttendanceCommandEnvelope<MemberAttendanceRecordWire>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: MEMBER_ATTENDANCE_ENDPOINTS.CREATE, idempotencyKey, payload: dto },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new MemberAttendanceStaffMissingException();
        const attendanceDate = assertMemberAttendanceDate(dto.date);
        const today = formatDateInTimezone(new Date(), staff.branch_timezone || 'Asia/Kolkata');
        if (attendanceDate > today) {
          throw new BadRequestException({
            message: 'Attendance date cannot be in the future.',
            error: 'VALIDATION_ERROR',
            errorCode: 'MEMBER_ATTENDANCE.DATE.FUTURE_FORBIDDEN',
            statusCode: HttpStatus.BAD_REQUEST,
          });
        }
        const checkInAt = parseMemberAttendanceTimestamp(dto.checkIn, attendanceDate, new Date()) ?? new Date();
        const checkOutAt = parseMemberAttendanceTimestamp(dto.checkOut, attendanceDate, null);
        assertMemberAttendanceTimeRange(checkInAt, checkOutAt);
        const member = await this.readRepo.findMemberForMarking(gymId, branchIdFromJwt, staff.id, dto.memberId);
        if (!member) throw new MemberAttendanceMemberNotFoundException();
        if (member.status === 'BLACKLISTED' || member.is_blacklisted) {
          throw new ConflictException({
            message: 'Blacklisted members cannot check in.',
            error: 'CONFLICT',
            errorCode: 'MEMBER_ATTENDANCE.MEMBER.BLACKLISTED',
            statusCode: HttpStatus.CONFLICT,
          });
        }
        if (!member.is_assigned) throw new MemberAttendanceMemberNotAssignedException();
        let wire: MemberAttendanceRecordWire;
        try {
          wire = await this.unitOfWork.execute(dataSource, async (session) => {
            const inserted = await this.writeRepo.insertMemberAttendance(session.manager, {
              gymId,
              branchId: member.branch_id,
              memberId: member.id,
              trainerId: staff.id,
              attendanceDate,
              checkInAt,
              checkOutAt,
              sessionType: toDbSessionType(dto.sessionType),
              checkInMethod: 'MANUAL',
              adminNotes: dto.notes ?? null,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MEMBER_ATTENDANCE_EVENTS.RECORD_CREATED,
              entityId: inserted.id,
              gymId,
              branchId: member.branch_id,
              actorId: actor.userId,
              correlationId: requestId,
              payload: { attendanceId: inserted.id, memberId: member.id, trainerId: staff.id, attendanceDate, sessionType: dto.sessionType ?? null },
            });
            return mapMemberAttendanceRowToWire({ ...inserted, member_name: member.full_name, member_phone: member.phone });
          });
        } catch (err) {
          if (isPgUniqueViolation(err)) throw new MemberAttendanceAlreadyRecordedException();
          throw err;
        }
        return {
          statusCode: HttpStatus.CREATED,
          body: { success: true, message: MEMBER_ATTENDANCE_MESSAGES.RECORD_CREATED, data: wire, requestId },
        };
      },
    );
  }

  /** Checks out an open MEMBER attendance record owned by this trainer (404 absent vs 403 unassigned vs 409 already out). */
  async checkOutMember(
    actor: AuthenticatedActor,
    recordId: string,
    dto: CheckOutMemberAttendanceDto,
    idempotencyKey?: string,
  ): Promise<MemberAttendanceCommandOutcome<null>> {
    const gymId = this.tenantContext.getGymId();
    const branchIdFromJwt = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<MemberAttendanceCommandEnvelope<null>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: `${MEMBER_ATTENDANCE_ENDPOINTS.CHECKOUT}:${recordId}`, idempotencyKey, payload: { recordId, ...dto } },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new MemberAttendanceStaffMissingException();
        const row = await this.readRepo.findMemberRecordForCheckout(gymId, branchIdFromJwt, staff.id, recordId);
        if (!row) throw new MemberAttendanceRecordNotFoundException();
        if (!row.is_assigned) throw new MemberAttendanceForbiddenRecordException();
        if (row.check_out_at) throw new MemberAttendanceAlreadyCheckedOutException();
        const civilDate = formatMemberAttendanceDate(row.attendance_date);
        const checkOutAt = parseMemberAttendanceTimestamp(dto.checkOutTime, civilDate, new Date()) ?? new Date();
        assertMemberAttendanceTimeRange(toDateOrNull(row.check_in_at), checkOutAt);
        await this.unitOfWork.execute(dataSource, async (session) => {
          const updated = await this.writeRepo.checkOutMemberRecord(session.manager, gymId, row.id, checkOutAt);
          if (!updated) throw new MemberAttendanceAlreadyCheckedOutException();
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: MEMBER_ATTENDANCE_EVENTS.RECORD_CHECKED_OUT,
            entityId: row.id,
            gymId,
            branchId: row.branch_id,
            actorId: actor.userId,
            correlationId: requestId,
            payload: { attendanceId: row.id, memberId: row.subject_id, checkOutAt: checkOutAt.toISOString() },
          });
        });
        return {
          statusCode: HttpStatus.OK,
          body: { success: true, message: MEMBER_ATTENDANCE_MESSAGES.CHECKOUT_RECORDED, data: null, requestId },
        };
      },
    );
  }
}
