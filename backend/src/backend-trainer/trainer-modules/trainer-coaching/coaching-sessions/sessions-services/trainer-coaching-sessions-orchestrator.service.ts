// RESPONSIBILITY: Transactional orchestrator for session scheduling, edits, soft-cancel, and attendance/no-show with Rule 103 idempotency (Rules 8A.1, 22, 30, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService.executeOnce -> UnitOfWork(TENANT_DB) -> Read/WriteRepo -> ApiSuccess.

import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_SESSION_ENDPOINTS,
  TRAINER_SESSION_EVENTS,
  TRAINER_SESSION_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';
import {
  buildScheduledAtUtc,
  formatInstantInSessionTimezone,
  formatLocationNotes,
  parseDurationMinutes,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-domain/trainer-coaching-sessions.domain';
import {
  TrainerBookingRequestNotFoundException,
  TrainerSessionInvalidStateException,
  TrainerSessionMemberNotAssignedException,
  TrainerSessionMemberRequiredException,
  TrainerSessionNotFoundException,
  TrainerSessionSlotConflictException,
  TrainerSessionStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-exceptions/trainer-coaching-sessions.exceptions';
import { mapSessionRowToWire } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-mappers/trainer-coaching-sessions.mapper';
import { TrainerSessionReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-repositories/trainer-coaching-sessions-read.repository';
import { TrainerSessionWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-repositories/trainer-coaching-sessions-write.repository';

import type {
  CreateTrainerSessionDto,
  MarkTrainerSessionAttendanceDto,
  UpdateTrainerSessionDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-dto/trainer-coaching-sessions-write.dto';
import type {
  TrainerSessionCommandEnvelope,
  TrainerSessionCommandOutcome,
  TrainerSessionWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Coordinates idempotent TENANT_DB transactions for coaching sessions (zero direct sibling writes). */
@Injectable()
export class TrainerSessionOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: TrainerSessionReadRepository,
    private readonly writeRepo: TrainerSessionWriteRepository,
  ) {}

  /** Schedules a new 1:1 PT session verifying trainer assignment and slot overlap. */
  async createSession(actor: AuthenticatedActor, dto: CreateTrainerSessionDto, idempotencyKey?: string): Promise<TrainerSessionCommandOutcome<TrainerSessionWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_SESSION_ENDPOINTS.CREATE, idempotencyKey, payload: dto },
      async () => {
        if (!dto.memberId) throw new TrainerSessionMemberRequiredException();
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerSessionStaffMissingException();
        const resolvedBranchId = branchId ?? staff.primary_branch_id;
        if (!resolvedBranchId) throw new TrainerSessionStaffMissingException();
        if (!(await this.readRepo.isMemberAssignedToTrainer(gymId, branchId, staff.id, dto.memberId))) {
          throw new TrainerSessionMemberNotAssignedException();
        }
        const tz = await this.readRepo.findTenantTimezone(gymId, resolvedBranchId);
        const scheduledAt = buildScheduledAtUtc(dto.date, dto.time, tz);
        const today = formatDateInTimezone(new Date(), tz);
        if (dto.date.slice(0, 10) < today) {
          throw new BadRequestException({
            message: 'Coaching sessions cannot be scheduled in the past.',
            error: ERROR_CATEGORIES.VALIDATION_ERROR,
            errorCode: 'COACHING.SESSION.PAST_DATE_FORBIDDEN',
            statusCode: HttpStatus.BAD_REQUEST,
          });
        }
        const durationMinutes = parseDurationMinutes(dto.duration);
        const notes = formatLocationNotes(dto.location, dto.room);
        const createdId = await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.lockTrainerStaffRow(session.manager, gymId, staff.id);
          if (await this.readRepo.hasOverlappingSession(gymId, staff.id, scheduledAt, durationMinutes, undefined, session.manager)) {
            throw new TrainerSessionSlotConflictException();
          }
          const id = await this.writeRepo.insertSession(session.manager, {
            gymId, branchId: resolvedBranchId, memberId: dto.memberId!, trainerStaffId: staff.id,
            scheduledAt, durationMinutes, notes,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_SESSION_EVENTS.CREATED, sessionId: id, gymId, branchId: resolvedBranchId,
            actorId: actor.userId, correlationId: requestId, payload: { sessionId: id, memberId: dto.memberId, durationMinutes },
          });
          return id;
        });
        const row = await this.readRepo.findSessionById(gymId, staff.id, createdId);
        if (!row) throw new TrainerSessionNotFoundException();
        return { statusCode: HttpStatus.CREATED, body: { success: true as const, message: TRAINER_SESSION_MESSAGES.CREATED, data: mapSessionRowToWire(row, tz), requestId } };
      },
    );
  }

  /** Updates time, duration, or location notes on a SCHEDULED session owned by trainer. */
  async updateSession(actor: AuthenticatedActor, id: string, dto: UpdateTrainerSessionDto, idempotencyKey?: string): Promise<TrainerSessionCommandOutcome<TrainerSessionWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_SESSION_ENDPOINTS.UPDATE(id), idempotencyKey, payload: { id, ...dto } },
      async () => {
        if (dto.time === undefined && dto.duration === undefined && dto.location === undefined && dto.room === undefined) {
          throw new BadRequestException({
            message: 'At least one updatable field must be provided.',
            error: ERROR_CATEGORIES.VALIDATION_ERROR,
            errorCode: 'TRAINER_SESSIONS.PAYLOAD.EMPTY_UPDATE',
            statusCode: HttpStatus.BAD_REQUEST,
          });
        }
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerSessionStaffMissingException();
        const existing = await this.readRepo.findSessionById(gymId, staff.id, id);
        if (!existing) throw new TrainerSessionNotFoundException();
        if (existing.status !== 'SCHEDULED') throw new TrainerSessionInvalidStateException();
        const tz = await this.readRepo.findTenantTimezone(gymId, existing.branch_id ?? branchId);
        const curDt = existing.scheduled_at instanceof Date ? existing.scheduled_at : new Date(existing.scheduled_at);
        const dateStr = formatInstantInSessionTimezone(curDt, tz).sessionDate;
        const scheduledAt = dto.time ? buildScheduledAtUtc(dateStr, dto.time, tz) : curDt;
        const durationMinutes = dto.duration ? parseDurationMinutes(dto.duration) : existing.duration_minutes;
        const notes = dto.location !== undefined || dto.room !== undefined ? formatLocationNotes(dto.location, dto.room) : existing.notes;
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.lockTrainerStaffRow(session.manager, gymId, staff.id);
          if (await this.readRepo.hasOverlappingSession(gymId, staff.id, scheduledAt, durationMinutes, id, session.manager)) {
            throw new TrainerSessionSlotConflictException();
          }
          await this.writeRepo.updateSession(session.manager, { gymId, trainerStaffId: staff.id, id, scheduledAt, durationMinutes, notes });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_SESSION_EVENTS.UPDATED, sessionId: id, gymId, branchId,
            actorId: actor.userId, correlationId: requestId, payload: { sessionId: id, durationMinutes },
          });
        });
        const updated = await this.readRepo.findSessionById(gymId, staff.id, id);
        if (!updated) throw new TrainerSessionNotFoundException();
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_SESSION_MESSAGES.UPDATED, data: mapSessionRowToWire(updated, tz), requestId } };
      },
    );
  }

  /** Marks attendance (COMPLETED + outbox event) or No Show (MISSED) per FE dual-intent contract. */
  async markAttendanceOrNoShow(actor: AuthenticatedActor, id: string, dto: MarkTrainerSessionAttendanceDto, idempotencyKey?: string): Promise<TrainerSessionCommandOutcome<null>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_SESSION_ENDPOINTS.ATTENDANCE(id), idempotencyKey, payload: { id, memberIds: dto.memberIds ?? [] } },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerSessionStaffMissingException();
        const existing = await this.readRepo.findSessionById(gymId, staff.id, id);
        if (!existing) throw new TrainerSessionNotFoundException();
        if (existing.status !== 'SCHEDULED') throw new TrainerSessionInvalidStateException();
        const isNoShow = !dto.memberIds || dto.memberIds.length === 0;
        if (!isNoShow && !dto.memberIds!.includes(existing.member_id)) throw new TrainerSessionMemberNotAssignedException();
        const nextStatus = isNoShow ? 'MISSED' : 'COMPLETED';
        const eventName = isNoShow ? TRAINER_SESSION_EVENTS.NO_SHOW : TRAINER_SESSION_EVENTS.COMPLETED;
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.updateSessionStatus(session.manager, gymId, staff.id, id, nextStatus);
          const ptAssignmentId = isNoShow
            ? null
            : await this.writeRepo.decrementActivePtAssignment(session.manager, gymId, existing.member_id, staff.id);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName, sessionId: id, gymId, branchId, actorId: actor.userId, correlationId: requestId,
            payload: { sessionId: id, memberId: existing.member_id, trainerStaffId: staff.id, status: nextStatus, ptAssignmentId },
          });
        });
        const message = isNoShow ? TRAINER_SESSION_MESSAGES.NO_SHOW_MARKED : TRAINER_SESSION_MESSAGES.ATTENDANCE_MARKED;
        return { statusCode: HttpStatus.OK, body: { success: true as const, message, data: null, requestId } };
      },
    );
  }

  /** Soft-cancels a session preserving historical audit trail returning data: null. */
  async cancelSession(actor: AuthenticatedActor, id: string, idempotencyKey?: string): Promise<TrainerSessionCommandOutcome<null>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_SESSION_ENDPOINTS.CANCEL(id), idempotencyKey, payload: { id } },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerSessionStaffMissingException();
        const existing = await this.readRepo.findSessionById(gymId, staff.id, id);
        if (!existing) throw new TrainerSessionNotFoundException();
        if (existing.status !== 'SCHEDULED') throw new TrainerSessionInvalidStateException();
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.cancelSession(session.manager, gymId, staff.id, id);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_SESSION_EVENTS.CANCELLED, sessionId: id, gymId, branchId,
            actorId: actor.userId, correlationId: requestId, payload: { sessionId: id, cancelled: true },
          });
        });
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_SESSION_MESSAGES.CANCELLED, data: null, requestId } };
      },
    );
  }

  /** Honest 404 until persistent booking_requests table exists (CONTRACT_MISSING — never fakes success). */
  async respondBookingRequest(actor: AuthenticatedActor, id: string, action: 'accept' | 'decline', idempotencyKey?: string): Promise<TrainerSessionCommandOutcome<null>> {
    const { gymId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const endpoint = action === 'accept' ? TRAINER_SESSION_ENDPOINTS.ACCEPT_REQUEST(id) : TRAINER_SESSION_ENDPOINTS.DECLINE_REQUEST(id);
    return this.idempotency.executeOnce<TrainerSessionCommandEnvelope<null>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint, idempotencyKey, payload: { id, action } },
      async () => {
        throw new TrainerBookingRequestNotFoundException();
      },
    );
  }

  private readScope(): { gymId: string; branchId: string | null; requestId: string } {
    return {
      gymId: this.tenantContext.getGymId(),
      branchId: this.tenantContext.getTenantScope().branchId ?? null,
      requestId: this.tenantContext.getRequestId(),
    };
  }
}
