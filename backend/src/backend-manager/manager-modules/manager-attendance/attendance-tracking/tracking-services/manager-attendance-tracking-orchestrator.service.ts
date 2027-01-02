// RESPONSIBILITY: Atomic orchestrator for attendance mark & check-out with Rule 103 idempotency, TZ parsing, duplicate 409 & afterCommit cache bump.
// FLOW: CommandController -> IdempotencyService -> UnitOfWorkService -> Lookup/Write/ReadRepo -> Outbox/Audit -> onAfterCommit cache bump.
import { ConflictException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_ATTENDANCE_TRACKING_EVENTS } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking-events.constants';
import {
  ATTENDANCE_CACHE_CONFIG,
  ATTENDANCE_MESSAGES,
  ATTENDANCE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';
import {
  getPgErrorCode,
  normalizeStatusToDb,
  parseCheckInTimestamp,
  parseCivilDate,
  toDbMethod,
  toDbSession,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-domain/manager-attendance-tracking.domain';
import {
  AttendanceAlreadyCheckedOutException,
  AttendanceDuplicateException,
  AttendanceInvalidDateException,
  AttendanceInvalidIdException,
  AttendanceInvalidSubjectException,
  AttendanceInvalidTimeException,
  AttendanceMutationFailedException,
  AttendanceNotCheckedInException,
  AttendanceNotFoundException,
  AttendanceSubjectNotFoundException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-exceptions/manager-attendance-tracking.exceptions';
import { toAttendanceWire } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-mappers/manager-attendance-tracking.mapper';
import { ManagerAttendanceTrackingLookupRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-lookup.repository';
import { ManagerAttendanceTrackingReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-read.repository';
import { ManagerAttendanceTrackingWriteRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-write.repository';

import type {
  MarkAttendanceDto,
  UpdateAttendanceDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-dto/manager-attendance-tracking-write.dto';
import type { AttendanceWire } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

@Injectable()
export class ManagerAttendanceTrackingOrchestratorService {
  private readonly logger = new Logger(ManagerAttendanceTrackingOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerAttendanceTrackingReadRepository,
    private readonly lookupRepo: ManagerAttendanceTrackingLookupRepository,
    private readonly writeRepo: ManagerAttendanceTrackingWriteRepository,
  ) {}

  private async invalidateCache(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(ATTENDANCE_CACHE_CONFIG.NAMESPACE, gymId, ATTENDANCE_CACHE_CONFIG.LIST_VERSION_KEY);
    await this.redisCache.set(verKey, generateUuidV4(), ATTENDANCE_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (error instanceof HttpException) { throw error; }
    if (getPgErrorCode(error) === '23505') throw new AttendanceDuplicateException();
    if (getPgErrorCode(error) === '23503') throw new AttendanceSubjectNotFoundException();
    this.logger.error(`Attendance ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new AttendanceMutationFailedException();
  }

  async markAttendance(
    actor: AuthenticatedActor,
    dto: MarkAttendanceDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<AttendanceWire>>> {
    const subjectId = dto.type === 'MEMBER' ? dto.memberId : dto.staffId;
    if (!subjectId) throw new AttendanceInvalidSubjectException();
    const date = parseCivilDate(dto.date);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const status = normalizeStatusToDb(dto.status) ?? 'PRESENT';
    const adminNotes = dto.notes ? sanitizePlainText(dto.notes) : null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST /api/v1/manager/attendance', idempotencyKey, payload: { ...dto, date, subjectId } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const requireActiveStaff = status !== 'ABSENT' && status !== 'ON_LEAVE';
            const owner = dto.type === 'MEMBER'
              ? await this.lookupRepo.findActiveMemberOwner(session.manager, gymId, subjectId, branchId)
              : await this.lookupRepo.findActiveStaffOwner(session.manager, gymId, subjectId, branchId, requireActiveStaff);
            if (!owner) throw new AttendanceSubjectNotFoundException();
            if (dto.type === 'MEMBER' && (owner.status === 'BLACKLISTED' || owner.is_blacklisted)) {
              throw new ConflictException({
                message: 'Blacklisted members cannot check in.',
                error: 'CONFLICT',
                errorCode: 'ATTENDANCE.MEMBER.BLACKLISTED',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            if (dto.type === 'MEMBER' && owner.status === 'EXPIRED' && status !== 'ABSENT' && status !== 'ON_LEAVE') {
              throw new ConflictException({
                message: 'Expired members cannot check in.',
                error: 'CONFLICT',
                errorCode: 'ATTENDANCE.MEMBER.EXPIRED',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            if (dto.trainerId) {
              const trainer = await this.lookupRepo.findActiveStaffOwner(session.manager, gymId, dto.trainerId, branchId);
              if (!trainer) throw new AttendanceSubjectNotFoundException();
            }
            const tz = await this.readRepo.getTenantTimezone(gymId, session.manager);
            if (date > formatDateInTimezone(new Date(), tz)) {
              throw new AttendanceInvalidDateException();
            }
            const checkInAt = status === 'ABSENT' || status === 'ON_LEAVE'
              ? null
              : dto.checkIn ? parseCheckInTimestamp(dto.checkIn, date, tz) : new Date();
            const id = await this.writeRepo.insertRecord(session.manager, {
              gymId, branchId: owner.branch_id, subjectType: dto.type, subjectId, attendanceDate: date,
              status, checkInAt, sessionType: dto.type === 'MEMBER' ? toDbSession(dto.sessionType) : null,
              checkInMethod: toDbMethod(dto.checkInMethod), trainerId: dto.trainerId ?? null,
              staffRoleLabel: dto.type === 'STAFF' ? (owner.role_code ?? null) : null, adminNotes,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_ATTENDANCE_TRACKING_EVENTS.MARKED, gymId, branchId: owner.branch_id, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { subjectType: dto.type, subjectId, date, status },
              eventPayload: { attendanceRecordId: id, subjectType: dto.type, subjectId, date, status },
            });
            const row = await this.readRepo.findById(gymId, id, session.manager);
            if (!row) throw new AttendanceMutationFailedException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return toAttendanceWire(row);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: ATTENDANCE_MESSAGES.MARKED, data, requestId } };
        } catch (error) { this.rethrowKnownOrFail(error, 'mark', gymId, requestId); }
      },
    );
  }

  async updateAttendance(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateAttendanceDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<AttendanceWire>>> {
    if (!ATTENDANCE_PATTERNS.UUID.test(id)) throw new AttendanceInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/manager/attendance/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockRecordById(session.manager, gymId, branchId, id);
            if (!locked) throw new AttendanceNotFoundException();
            const tz = await this.readRepo.getTenantTimezone(gymId, session.manager);
            const nextStatus = dto.status ? (normalizeStatusToDb(dto.status) ?? locked.status) : locked.status;
            const dateStr = locked.attendance_date;
            const toDateOrNull = (v: string | Date | null): Date | null => (v ? (v instanceof Date ? v : new Date(v)) : null);
            const nextCheckIn = nextStatus === 'ABSENT' || nextStatus === 'ON_LEAVE'
              ? null
              : dto.checkIn
                ? parseCheckInTimestamp(dto.checkIn, dateStr, tz)
                : toDateOrNull(locked.check_in_at);
            const nextCheckOut = nextStatus === 'ABSENT' || nextStatus === 'ON_LEAVE'
              ? null
              : dto.checkOut
                ? parseCheckInTimestamp(dto.checkOut, dateStr, tz)
                : toDateOrNull(locked.check_out_at);
            if (nextCheckIn && nextCheckOut && nextCheckOut.getTime() < nextCheckIn.getTime()) {
              throw new AttendanceInvalidTimeException();
            }
            const nextNotes = dto.notes !== undefined ? (dto.notes ? sanitizePlainText(dto.notes) : null) : undefined;
            await session.manager.query(
              `UPDATE "attendance_records"
               SET "status" = $1::"attend_status_enum",
                   "check_in_at" = $2::timestamptz,
                   "check_out_at" = $3::timestamptz,
                   "admin_notes" = CASE WHEN $4::boolean THEN $5 ELSE "admin_notes" END,
                   "updated_at" = now()
               WHERE "id" = $6::uuid AND "gym_id" = $7::uuid AND "branch_id" = $8::uuid AND "deleted_at" IS NULL`,
              [nextStatus, nextCheckIn, nextCheckOut, nextNotes !== undefined, nextNotes ?? null, id, gymId, locked.branch_id],
            );
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_ATTENDANCE_TRACKING_EVENTS.MARKED, gymId, branchId: locked.branch_id, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status },
              newValue: { status: nextStatus, checkInAt: nextCheckIn, checkOutAt: nextCheckOut },
              eventPayload: { attendanceRecordId: id, subjectType: locked.subject_type, subjectId: locked.subject_id, status: nextStatus, updated: true },
            });
            const row = await this.readRepo.findById(gymId, id, session.manager);
            if (!row) throw new AttendanceNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return toAttendanceWire(row);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: 'Attendance record updated.', data, requestId } };
        } catch (error) { this.rethrowKnownOrFail(error, 'update', gymId, requestId); }
      },
    );
  }

  async checkOutAttendance(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<AttendanceWire>>> {
    if (!ATTENDANCE_PATTERNS.UUID.test(id)) throw new AttendanceInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `POST /api/v1/manager/attendance/checkout/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockRecordById(session.manager, gymId, branchId, id);
            if (!locked) throw new AttendanceNotFoundException();
            if (locked.status === 'ABSENT' || locked.status === 'ON_LEAVE') throw new AttendanceNotCheckedInException();
            if (locked.check_out_at) throw new AttendanceAlreadyCheckedOutException();
            const affected = await this.writeRepo.checkOutRecordById(session.manager, gymId, branchId, id);
            if (affected === 0) throw new AttendanceAlreadyCheckedOutException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_ATTENDANCE_TRACKING_EVENTS.CHECKED_OUT, gymId, branchId: locked.branch_id, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { checkedOut: false }, newValue: { checkedOut: true },
              eventPayload: { attendanceRecordId: id, subjectType: locked.subject_type, subjectId: locked.subject_id },
            });
            const row = await this.readRepo.findById(gymId, id, session.manager);
            if (!row) throw new AttendanceNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return toAttendanceWire(row);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: ATTENDANCE_MESSAGES.CHECKED_OUT, data, requestId } };
        } catch (error) { this.rethrowKnownOrFail(error, 'checkout', gymId, requestId); }
      },
    );
  }
}
