// RESPONSIBILITY: Autonomous NestJS sub-module bundling trainer notes selector, edit, and soft-delete components (Rules 0A.2, 0E, 8).
// FLOW: TrainerMembersModule imports MembersTrainerNotesModule BEFORE MembersDirectoryAndProfileModule so static notes-members precedes :id.

import { Module } from '@nestjs/common';

import { TrainerNotesCommandController } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-controllers/trainer-members-trainer-notes-command.controller';
import { TrainerNotesQueryController } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-controllers/trainer-members-trainer-notes-query.controller';
import { TrainerNotesReadRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-repositories/trainer-members-trainer-notes-read.repository';
import { TrainerNotesWriteRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-repositories/trainer-members-trainer-notes-write.repository';
import { TrainerNotesOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-services/trainer-members-trainer-notes-orchestrator.service';
import { TrainerNotesQueryService } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-services/trainer-members-trainer-notes-query.service';

/** Autonomous Tier-4 NestJS module for trainer_members/members_trainer_notes. */
@Module({
  controllers: [TrainerNotesQueryController, TrainerNotesCommandController],
  providers: [
    TrainerNotesReadRepository,
    TrainerNotesWriteRepository,
    TrainerNotesQueryService,
    TrainerNotesOrchestratorService,
  ],
})
export class MembersTrainerNotesModule {}
