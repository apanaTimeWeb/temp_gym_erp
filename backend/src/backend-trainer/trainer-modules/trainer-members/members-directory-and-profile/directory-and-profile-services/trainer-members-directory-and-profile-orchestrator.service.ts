// RESPONSIBILITY: Orchestrates idempotent member updates, diet/workout assignment, note creation, and broadcast queuing atomically on TENANT_DB (Rules 8A.1, 8B, 30, 46, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(TENANT_DB) -> UnitOfWork(TENANT_DB) -> WriteRepo -> QueryService.

import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';

import { normalizeEmail, normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_MEMBERS_AUDIT_ENTITIES,
  TRAINER_MEMBERS_ENDPOINTS,
  TRAINER_MEMBERS_EVENTS,
  TRAINER_MEMBERS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-constants/trainer-members-directory-and-profile.constants';
import { parseEmergencyContact } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-domain/trainer-members-directory-and-profile.domain';
import {
  TrainerMembersInvalidBroadcastException,
  TrainerMembersInvalidNoteException,
  TrainerMembersMemberNotFoundException,
  TrainerMembersPlanNotFoundException,
  TrainerMembersTrainerNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-exceptions/trainer-members-directory-and-profile.exceptions';
import { TrainerMembersPlansRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-plans.repository';
import { TrainerMembersReadRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-read.repository';
import { TrainerMembersWriteRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-write.repository';
import { TrainerMembersQueryService } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-services/trainer-members-directory-and-profile-query.service';

import type {
  CreateTrainerMemberNoteDto,
  SendTrainerBroadcastDto,
  UpdateTrainerMemberDto,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-dto/trainer-members-directory-and-profile-write.dto';
import type { MemberFieldPatchInput } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-write.repository';
import type {
  TrainerBroadcastSendResultWireData,
  TrainerMembersCommandResult,
  TrainerMemberWireData,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Orchestrator for single-DB TENANT_DB member profile, coaching assignment, note, and broadcast mutations. */
@Injectable()
export class TrainerMembersOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerMembersReadRepository,
    private readonly plansRepo: TrainerMembersPlansRepository,
    private readonly writeRepo: TrainerMembersWriteRepository,
    private readonly queryService: TrainerMembersQueryService,
  ) {}

  /** Updates allowlisted trainer-permitted member fields and optional diet/workout assignments atomically. */
  async updateMember(
    actor: AuthenticatedActor,
    memberId: string,
    dto: UpdateTrainerMemberDto,
    idempotencyKey: string | undefined,
  ): Promise<TrainerMembersCommandResult<TrainerMemberWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    const outcome = await this.idempotency.executeOnce(
      {
        dataSource, actorId: actor.userId, tenantScope: gymId,
        endpoint: TRAINER_MEMBERS_ENDPOINTS.UPDATE_MEMBER(memberId), idempotencyKey, payload: dto,
      },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerMembersTrainerNotFoundException();
        const existing = await this.readRepo.findAssignedMemberById(gymId, branchId, staff.id, memberId);
        if (!existing) throw new TrainerMembersMemberNotFoundException();
        await this.assertPlansExist(gymId, dto);
        const patch = this.buildSafePatch(dto);
        if (Object.keys(patch).length === 0 && dto.assignedDietId === undefined && dto.assignedWorkoutId === undefined) {
          throw new BadRequestException({
            message: 'At least one field must be provided to update member.',
            error: 'VALIDATION_ERROR',
            errorCode: 'MEMBERS.PAYLOAD.EMPTY_UPDATE',
            statusCode: HttpStatus.BAD_REQUEST,
          });
        }

        await this.unitOfWork.execute(dataSource, async (session) => {
          const changed = await this.writeRepo.updateMemberFields(session.manager, gymId, memberId, patch);
          if (dto.assignedDietId !== undefined) {
            await this.writeRepo.replaceAssignedDiet(session.manager, gymId, memberId, dto.assignedDietId);
            changed.push('assignedDietId');
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: TRAINER_MEMBERS_EVENTS.DIET_ASSIGNED, gymId, branchId, actorId: actor.userId,
              entityType: TRAINER_MEMBERS_AUDIT_ENTITIES.MEMBERS, aggregateId: memberId, correlationId: requestId,
              eventPayload: { memberId, dietPlanId: dto.assignedDietId }, newValue: { assignedDietId: dto.assignedDietId },
            });
          }
          if (dto.assignedWorkoutId !== undefined) {
            await this.writeRepo.replaceAssignedWorkout(session.manager, gymId, memberId, dto.assignedWorkoutId);
            changed.push('assignedWorkoutId');
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: TRAINER_MEMBERS_EVENTS.WORKOUT_ASSIGNED, gymId, branchId, actorId: actor.userId,
              entityType: TRAINER_MEMBERS_AUDIT_ENTITIES.MEMBERS, aggregateId: memberId, correlationId: requestId,
              eventPayload: { memberId, workoutPlanId: dto.assignedWorkoutId }, newValue: { assignedWorkoutId: dto.assignedWorkoutId },
            });
          }
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_MEMBERS_EVENTS.MEMBER_UPDATED, gymId, branchId, actorId: actor.userId,
            entityType: TRAINER_MEMBERS_AUDIT_ENTITIES.MEMBERS, aggregateId: memberId, correlationId: requestId,
            eventPayload: { memberId, fieldsChanged: changed }, newValue: { fieldsChanged: changed },
          });
        });

        const fresh = await this.queryService.getMemberDetail(actor.userId, memberId);
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_MEMBERS_MESSAGES.UPDATED, data: fresh, requestId } };
      },
    );
    return outcome;
  }

  /** Appends a sanitized observation note on an assigned member and returns refreshed member detail. */
  async addMemberNote(
    actor: AuthenticatedActor,
    memberId: string,
    dto: CreateTrainerMemberNoteDto,
    idempotencyKey: string | undefined,
  ): Promise<TrainerMembersCommandResult<TrainerMemberWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const noteText = sanitizePlainText(dto.text);

    return this.idempotency.executeOnce(
      {
        dataSource, actorId: actor.userId, tenantScope: gymId,
        endpoint: TRAINER_MEMBERS_ENDPOINTS.ADD_NOTE(memberId), idempotencyKey, payload: { text: noteText },
      },
      async () => {
        if (noteText.length === 0) throw new TrainerMembersInvalidNoteException();
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerMembersTrainerNotFoundException();
        const existing = await this.readRepo.findAssignedMemberById(gymId, branchId, staff.id, memberId);
        if (!existing) throw new TrainerMembersMemberNotFoundException();

        await this.unitOfWork.execute(dataSource, async (session) => {
          const noteId = await this.writeRepo.insertTrainerNote(session.manager, {
            gymId, branchId: branchId ?? staff.primary_branch_id, memberId, trainerStaffId: staff.id, noteText,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_MEMBERS_EVENTS.NOTE_CREATED, gymId, branchId, actorId: actor.userId,
            entityType: TRAINER_MEMBERS_AUDIT_ENTITIES.TRAINER_NOTES, aggregateId: noteId, correlationId: requestId,
            eventPayload: { noteId, memberId, trainerStaffId: staff.id }, newValue: { memberId, created: true },
          });
        });

        const fresh = await this.queryService.getMemberDetail(actor.userId, memberId);
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_MEMBERS_MESSAGES.NOTE_SAVED, data: fresh, requestId } };
      },
    );
  }

  /** Queues a tenant-scoped trainer broadcast event atomically via outbox (no raw message text in audit logs). */
  async sendBroadcast(
    actor: AuthenticatedActor,
    dto: SendTrainerBroadcastDto,
    idempotencyKey: string | undefined,
  ): Promise<TrainerMembersCommandResult<TrainerBroadcastSendResultWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const cleanMessage = sanitizePlainText(dto.message);
    const cleanSubject = dto.subject ? sanitizePlainText(dto.subject) : '';

    return this.idempotency.executeOnce(
      {
        dataSource, actorId: actor.userId, tenantScope: gymId,
        endpoint: TRAINER_MEMBERS_ENDPOINTS.SEND_BROADCAST, idempotencyKey,
        payload: { audience: dto.audience, channel: dto.channel, subject: cleanSubject, message: cleanMessage },
      },
      async () => {
        if (cleanMessage.length === 0) throw new TrainerMembersInvalidBroadcastException();
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerMembersTrainerNotFoundException();
        const summary = await this.readRepo.getBroadcastSummary(gymId, branchId, staff.id);
        const recipientCount = dto.audience === 'ATTENTION_ONLY' ? summary.attentionCount : summary.totalCount;
        const sentAt = new Date().toISOString();

        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_MEMBERS_EVENTS.BROADCAST_REQUESTED, gymId, branchId, actorId: actor.userId,
            entityType: TRAINER_MEMBERS_AUDIT_ENTITIES.BROADCAST, aggregateId: staff.id, correlationId: requestId,
            eventPayload: { trainerStaffId: staff.id, audience: dto.audience, channel: dto.channel, recipientCount, subject: cleanSubject, messageLength: cleanMessage.length },
            newValue: { audience: dto.audience, channel: dto.channel, recipientCount },
          });
        });

        const noun = recipientCount === 1 ? 'trainee' : 'trainees';
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: `Broadcast queued for ${recipientCount} ${noun}.`,
            data: { recipientCount, audience: dto.audience, channel: dto.channel, sentAt },
            requestId,
          },
        };
      },
    );
  }

  private async assertPlansExist(gymId: string, dto: UpdateTrainerMemberDto): Promise<void> {
    if (dto.assignedDietId && !(await this.plansRepo.doesDietPlanExist(gymId, dto.assignedDietId))) {
      throw new TrainerMembersPlanNotFoundException();
    }
    if (dto.assignedWorkoutId && !(await this.plansRepo.doesWorkoutPlanExist(gymId, dto.assignedWorkoutId))) {
      throw new TrainerMembersPlanNotFoundException();
    }
  }

  private buildSafePatch(dto: UpdateTrainerMemberDto): MemberFieldPatchInput {
    const emergency = dto.emergencyContact !== undefined ? parseEmergencyContact(dto.emergencyContact) : undefined;
    const medicalFromArray = dto.medicalHistory ? dto.medicalHistory.map(sanitizePlainText).filter(Boolean).join('; ').slice(0, 1000) : undefined;
    const medicalFromAssessment = dto.assessment?.medicalHistory ? sanitizePlainText(dto.assessment.medicalHistory).slice(0, 1000) : undefined;
    return {
      ...(dto.name !== undefined ? { fullName: sanitizePlainText(dto.name) } : {}),
      ...(dto.email !== undefined ? { email: normalizeEmail(dto.email) } : {}),
      ...(dto.phone !== undefined ? { phone: normalizePhone(dto.phone) } : {}),
      ...(dto.gender !== undefined ? { gender: sanitizePlainText(dto.gender) } : {}),
      ...(dto.address !== undefined ? { address: sanitizePlainText(dto.address) } : {}),
      ...(dto.bloodGroup !== undefined ? { bloodGroup: sanitizePlainText(dto.bloodGroup) } : {}),
      ...(medicalFromAssessment ?? medicalFromArray !== undefined ? { medicalHistory: medicalFromAssessment ?? medicalFromArray } : {}),
      ...(emergency ? { emergencyContactName: emergency.name, emergencyContactPhone: emergency.phone } : {}),
    };
  }
}
