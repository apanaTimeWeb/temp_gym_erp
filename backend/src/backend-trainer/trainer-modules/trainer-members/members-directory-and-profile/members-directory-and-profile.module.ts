// RESPONSIBILITY: Autonomous NestJS sub-module bundling trainer members directory & profile controllers, services, and repositories (Rules 0A.2, 0E, 8).
// FLOW: TrainerMembersModule imports MembersDirectoryAndProfileModule (zero .forRoot() calls — Rule 0E).

import { Module } from '@nestjs/common';

import { TrainerMembersCommandController } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-controllers/trainer-members-directory-and-profile-command.controller';
import { TrainerMembersQueryController } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-controllers/trainer-members-directory-and-profile-query.controller';
import { TrainerMembersPlansRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-plans.repository';
import { TrainerMembersReadRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-read.repository';
import { TrainerMembersWriteRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-write.repository';
import { TrainerMembersOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-services/trainer-members-directory-and-profile-orchestrator.service';
import { TrainerMembersQueryService } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-services/trainer-members-directory-and-profile-query.service';

/** Autonomous Tier-4 NestJS module for trainer_members/members_directory_and_profile. */
@Module({
  controllers: [
    TrainerMembersQueryController,
    TrainerMembersCommandController,
  ],
  providers: [
    TrainerMembersReadRepository,
    TrainerMembersPlansRepository,
    TrainerMembersWriteRepository,
    TrainerMembersQueryService,
    TrainerMembersOrchestratorService,
  ],
})
export class MembersDirectoryAndProfileModule {}
