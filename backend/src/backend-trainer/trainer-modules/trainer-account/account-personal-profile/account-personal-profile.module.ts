// RESPONSIBILITY: Autonomous NestJS sub-module definition bundling trainer personal profile controllers, services, and repositories (Rules 0A.2, 0E, 8).
// FLOW: TrainerAccountModule imports AccountPersonalProfileModule (zero .forRoot() calls — Rule 0E).

import { Module } from '@nestjs/common';

import { TrainerAccountPersonalProfileCommandController } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-controllers/trainer-account-personal-profile-command.controller';
import { TrainerAccountPersonalProfileQueryController } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-controllers/trainer-account-personal-profile-query.controller';
import { TrainerAccountPersonalProfileReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-account-personal-profile-read.repository';
import { TrainerAccountPersonalProfileWriteRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-account-personal-profile-write.repository';
import { TrainerAccountPersonalProfileOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-services/trainer-account-personal-profile-orchestrator.service';
import { TrainerAccountPersonalProfileQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-services/trainer-account-personal-profile-query.service';

/** Autonomous Tier-4 NestJS module for trainer_account/account_personal_profile. */
@Module({
  controllers: [
    TrainerAccountPersonalProfileQueryController,
    TrainerAccountPersonalProfileCommandController,
  ],
  providers: [
    TrainerAccountPersonalProfileReadRepository,
    TrainerAccountPersonalProfileWriteRepository,
    TrainerAccountPersonalProfileQueryService,
    TrainerAccountPersonalProfileOrchestratorService,
  ],
})
export class AccountPersonalProfileModule {}
