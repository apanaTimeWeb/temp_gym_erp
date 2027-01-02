// RESPONSIBILITY: Atomic orchestrator for manual staff attendance create & adjust with Rule 103 idempotency, TZ parsing, duplicate 409, audit/outbox, and afterCommit cache invalidation.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(FOR UPDATE + audit + outbox) -> onAfterCommit ver bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  ATTENDANCE_CACHE_CONFIG,
  ATTENDANCE_EVENTS,
  ATTENDANCE_MESSAGES,
  ATTENDANCE_PATTERNS,
  StaffAttendanceStatus,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import {
  isPgUniqueViolation,
  parseAttendanceTimestamp,
  parseCivilDate,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-domain/admin-attendance-dashboard.domain';
import {
  AttendanceBranchNotFoundException,
  AttendanceDuplicateRecordException,
  AttendanceInvalidDateRangeException,
  AttendanceInvalidIdException,
  AttendanceInvalidTimeFormatException,
  AttendanceInvalidTimeOrderException,
  AttendanceMutationFailedException,
  AttendanceNotFoundException,
  AttendanceStaffNotFoundException,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-exceptions/admin-attendance-dashboard.exceptions';
import { mapStaffRowToWire } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-mappers/admin-attendance-dashboard.mapper';
import { AdminAttendanceDashboardMemberReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-member-read.repository';
import { AdminAttendanceDashboardStaffReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-staff-read.repository';
import { AdminAttendanceDashboardWriteRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-write.repository';
import {
  AttendanceCheckInMethod,
  AttendanceStatus,
  AttendanceSubjectType,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/attendance-record.entity';

import type { UpsertStaffAttendanceDto } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-dto/admin-attendance-dashboard-write.dto';
import type { StaffAttendanceWire } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow coordinator strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminAttendanceDashboardOrchestratorService {
  private readonly logger = new Logger(AdminAttendanceDashboardOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly memberRepo: AdminAttendanceDashboardMemberReadRepository,
    private readonly staffRepo: AdminAttendanceDashboardStaffReadRepository,
    private readonly writeRepo: AdminAttendanceDashboardWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCacheVersion(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(ATTENDANCE_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(verKey, generateUuidV4(), ATTENDANCE_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private resolveTimes(dto: UpsertStaffAttendanceDto, date: string, tz: string): { status: AttendanceStatus; checkInAt: Date | null; checkOutAt: Date | null } {
    if (dto.status === StaffAttendanceStatus.ON_LEAVE) return { status: AttendanceStatus.ON_LEAVE, checkInAt: null, checkOutAt: null };
    const checkInAt = parseAttendanceTimestamp(dto.checkInTime, date, tz);
    const rawOut = dto.checkOutTime?.trim();
    const checkOutAt = rawOut && rawOut !== '—' ? parseAttendanceTimestamp(rawOut, date, tz) : null;
    if (checkOutAt && checkOutAt.getTime() < checkInAt.getTime()) throw new AttendanceInvalidTimeOrderException();
    return {
      status:
        dto.status === StaffAttendanceStatus.LATE
          ? AttendanceStatus.LATE
          : dto.status === StaffAttendanceStatus.HALF_DAY
            ? AttendanceStatus.HALF_DAY
            : AttendanceStatus.PRESENT,
      checkInAt,
      checkOutAt,
    };
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof AttendanceInvalidIdException || error instanceof AttendanceInvalidDateRangeException ||
      error instanceof AttendanceInvalidTimeFormatException || error instanceof AttendanceInvalidTimeOrderException ||
      error instanceof AttendanceNotFoundException || error instanceof AttendanceBranchNotFoundException ||
      error instanceof AttendanceStaffNotFoundException || error instanceof AttendanceDuplicateRecordException
    ) { throw error; }
    if (isPgUniqueViolation(error)) throw new AttendanceDuplicateRecordException();
    this.logger.error(`Attendance ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new AttendanceMutationFailedException();
  }

  async createStaffRecord(actor: AuthenticatedActor, dto: UpsertStaffAttendanceDto, idempotencyKey: string | undefined): Promise<IdempotencyResult<ApiBody<StaffAttendanceWire>>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const date = parseCivilDate(dto.date);
    const branchName = sanitizePlainText(dto.branchName);
    const staffName = sanitizePlainText(dto.name);
    const adminNotes = dto.adminNotes ? sanitizePlainText(dto.adminNotes) : null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST /api/v1/admin/attendance/staff-records', idempotencyKey, payload: { ...dto, date, branchName, name: staffName, adminNotes } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const branchId = await this.staffRepo.findBranchIdByName(session.manager, gymId, branchName);
            if (!branchId) throw new AttendanceBranchNotFoundException();
            const requireActiveStaff = dto.status !== StaffAttendanceStatus.ON_LEAVE;
            const staffId = await this.staffRepo.findStaffOwnerId(session.manager, gymId, dto.staffId, staffName, branchId, requireActiveStaff);
            if (!staffId) throw new AttendanceStaffNotFoundException();
            const tz = await this.memberRepo.getTenantTimezone(gymId, session.manager);
            if (date > formatDateInTimezone(new Date(), tz)) {
              throw new AttendanceInvalidDateRangeException();
            }
            const { status, checkInAt, checkOutAt } = this.resolveTimes(dto, date, tz);
            const id = await this.writeRepo.insertRecord(session.manager, {
              gymId, branchId, subjectType: AttendanceSubjectType.STAFF, subjectId: staffId,
              attendanceDate: date, status, checkInAt, checkOutAt, checkInMethod: AttendanceCheckInMethod.MANUAL,
              staffRoleLabel: dto.role, shiftLabel: dto.shift, adminNotes,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: ATTENDANCE_EVENTS.STAFF_RECORD_CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { staffId, date, status, role: dto.role, shift: dto.shift },
              eventPayload: { attendanceRecordId: id, staffId, date, status },
            });
            const row = await this.staffRepo.findStaffRecordById(gymId, id, session.manager);
            if (!row) throw new AttendanceMutationFailedException();
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
            return mapStaffRowToWire(row, tz);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: ATTENDANCE_MESSAGES.STAFF_RECORD_CREATED, data, requestId } };
        } catch (error) { this.rethrowKnownOrFail(error, 'createStaff', gymId, requestId); }
      },
    );
  }

  async updateStaffRecord(actor: AuthenticatedActor, recordId: string, dto: UpsertStaffAttendanceDto, idempotencyKey: string | undefined): Promise<IdempotencyResult<ApiBody<StaffAttendanceWire>>> {
    if (!ATTENDANCE_PATTERNS.UUID.test(recordId)) throw new AttendanceInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const date = parseCivilDate(dto.date);
    const branchName = sanitizePlainText(dto.branchName);
    const adminNotes = dto.adminNotes ? sanitizePlainText(dto.adminNotes) : null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/admin/attendance/staff-records/${recordId}`, idempotencyKey, payload: { ...dto, date, branchName, adminNotes } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveStaffById(session.manager, gymId, recordId);
            if (!locked) throw new AttendanceNotFoundException();
            const branchId = await this.staffRepo.findBranchIdByName(session.manager, gymId, branchName);
            if (!branchId) throw new AttendanceBranchNotFoundException();
            const tz = await this.memberRepo.getTenantTimezone(gymId, session.manager);
            if (date > formatDateInTimezone(new Date(), tz)) {
              throw new AttendanceInvalidDateRangeException();
            }
            const { status, checkInAt, checkOutAt } = this.resolveTimes(dto, date, tz);
            const sameMs = (a: Date | string | null | undefined, b: Date | null): boolean =>
              (a ? new Date(a).getTime() : null) === (b ? b.getTime() : null);
            const lockedDate = String(locked.attendanceDate ?? '').slice(0, 10);
            const isNoOp =
              locked.branchId === branchId &&
              lockedDate === date &&
              locked.status === status &&
              sameMs(locked.checkInAt, checkInAt) &&
              sameMs(locked.checkOutAt, checkOutAt) &&
              (locked.staffRoleLabel ?? null) === dto.role &&
              (locked.shiftLabel ?? null) === dto.shift &&
              (locked.adminNotes ?? null) === adminNotes;
            if (!isNoOp) {
              await this.writeRepo.updateRecord(session.manager, gymId, recordId, {
                branchId, attendanceDate: date, status, checkInAt, checkOutAt, staffRoleLabel: dto.role, shiftLabel: dto.shift, adminNotes,
              });
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: ATTENDANCE_EVENTS.STAFF_RECORD_UPDATED, gymId, branchId, aggregateId: recordId,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { status: locked.status, date: locked.attendanceDate },
                newValue: { status, date, role: dto.role, shift: dto.shift },
                eventPayload: { attendanceRecordId: recordId, staffId: locked.subjectId, date, status },
              });
              session.onAfterCommit(() => this.bumpCacheVersion(gymId));
            }
            const row = await this.staffRepo.findStaffRecordById(gymId, recordId, session.manager);
            if (!row) throw new AttendanceNotFoundException();
            return mapStaffRowToWire(row, tz);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: ATTENDANCE_MESSAGES.STAFF_RECORD_UPDATED, data, requestId } };
        } catch (error) { this.rethrowKnownOrFail(error, 'updateStaff', gymId, requestId); }
      },
    );
  }
}
