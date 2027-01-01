// RESPONSIBILITY: Orchestrates idempotent trainer note updates and soft-deletes atomically with outbox + redacted audit (Rules 8A.1, 8B, 29, 30, 46, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(TENANT_DB) -> UnitOfWork(TENANT_DB) -> WriteRepo -> refreshed timeline.

import { HttpStatus, Injectable } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_NOTES_ENDPOINTS,
  TRAINER_NOTES_EVENTS,
  TRAINER_NOTES_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-constants/trainer-members-trainer-notes.constants';
import {
  TrainerNotesInvalidException,
  TrainerNotesMemberNotFoundException,
  TrainerNotesTrainerNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-exceptions/trainer-members-trainer-notes.exceptions';
import { TrainerNotesMapper } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-mappers/trainer-members-trainer-notes.mapper';
import { TrainerNotesReadRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-repositories/trainer-members-trainer-notes-read.repository';
import { TrainerNotesWriteRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-repositories/trainer-members-trainer-notes-write.repository';

import type { UpdateTrainerNoteDto } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-dto/trainer-members-trainer-notes-write.dto';
import type {
  TrainerNotesCommandResult,
  TrainerNotesMemberWireData,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-types/trainer-members-trainer-notes.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Orchestrator owning single-DB TENANT_DB note edit and soft-delete workflows. */
@Injectable()
export class TrainerNotesOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerNotesReadRepository,
    private readonly writeRepo: TrainerNotesWriteRepository,
  ) {}

  /** Updates sanitized note text atomically and returns refreshed member note timeline. */
  async updateNote(
    actor: AuthenticatedActor,
    memberId: string,
    noteId: string,
    dto: UpdateTrainerNoteDto,
    idempotencyKey: string | undefined,
  ): Promise<TrainerNotesCommandResult<TrainerNotesMemberWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const noteText = sanitizePlainText(dto.text);

    return this.idempotency.executeOnce(
      {
        dataSource, actorId: actor.userId, tenantScope: gymId,
        endpoint: TRAINER_NOTES_ENDPOINTS.UPDATE_NOTE(memberId, noteId),
        idempotencyKey, payload: { text: noteText },
      },
      async () => {
        if (noteText.length === 0) throw new TrainerNotesInvalidException();
        const { staffId, memberName } = await this.assertScopeAndMember(gymId, branchId, actor.userId, memberId);
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.updateNoteText(session.manager, { gymId, memberId, trainerStaffId: staffId, noteId, noteText });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_NOTES_EVENTS.UPDATED, gymId, branchId, actorId: actor.userId,
            noteId, memberId, correlationId: requestId, newValue: { memberId, updated: true },
          });
        });
        const data = await this.loadTimeline(gymId, memberId, staffId, memberName);
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_NOTES_MESSAGES.UPDATED, data, requestId } };
      },
    );
  }

  /** Soft-deletes a trainer-authored note atomically and returns refreshed timeline. */
  async deleteNote(
    actor: AuthenticatedActor,
    memberId: string,
    noteId: string,
    idempotencyKey: string | undefined,
  ): Promise<TrainerNotesCommandResult<TrainerNotesMemberWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource, actorId: actor.userId, tenantScope: gymId,
        endpoint: TRAINER_NOTES_ENDPOINTS.DELETE_NOTE(memberId, noteId),
        idempotencyKey, payload: { deleted: true, noteId },
      },
      async () => {
        const { staffId, memberName } = await this.assertScopeAndMember(gymId, branchId, actor.userId, memberId);
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.softDeleteNote(session.manager, { gymId, memberId, trainerStaffId: staffId, noteId });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_NOTES_EVENTS.DELETED, gymId, branchId, actorId: actor.userId,
            noteId, memberId, correlationId: requestId, newValue: { memberId, deleted: true },
          });
        });
        const data = await this.loadTimeline(gymId, memberId, staffId, memberName);
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_NOTES_MESSAGES.DELETED, data, requestId } };
      },
    );
  }

  private async assertScopeAndMember(
    gymId: string,
    branchId: string | null,
    userId: string,
    memberId: string,
  ): Promise<{ staffId: string; memberName: string }> {
    const staffId = await this.readRepo.findTrainerStaffId(gymId, userId);
    if (!staffId) throw new TrainerNotesTrainerNotFoundException();
    const member = await this.readRepo.findAssignedMemberBasic(gymId, branchId, staffId, memberId);
    if (!member) throw new TrainerNotesMemberNotFoundException();
    return { staffId, memberName: member.full_name };
  }

  private async loadTimeline(
    gymId: string,
    memberId: string,
    staffId: string,
    memberName: string,
  ): Promise<TrainerNotesMemberWireData> {
    const rows = await this.readRepo.findNotesByMemberAndTrainer(gymId, memberId, staffId);
    return {
      id: memberId,
      name: memberName,
      trainerNotes: rows.map((row) => TrainerNotesMapper.toNoteWire(TrainerNotesMapper.toDomain(row))),
    };
  }
}
