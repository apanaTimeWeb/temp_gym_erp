// RESPONSIBILITY: Autonomous NestJS sub-module bundling trainer notifications controllers, services, and repositories (Rules 0A.2, 0E, 8).
// FLOW: TrainerAccountModule imports AccountNotificationsModule (zero .forRoot() calls — Rule 0E).

import { Module } from '@nestjs/common';

import { TrainerAccountNotificationsCommandController } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-controllers/trainer-account-notifications-command.controller';
import { TrainerAccountNotificationsQueryController } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-controllers/trainer-account-notifications-query.controller';
import { TrainerAccountNotificationsReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-repositories/trainer-account-notifications-read.repository';
import { TrainerAccountNotificationsWriteRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-repositories/trainer-account-notifications-write.repository';
import { TrainerAccountNotificationsOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-services/trainer-account-notifications-orchestrator.service';
import { TrainerAccountNotificationsQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-services/trainer-account-notifications-query.service';

/** Autonomous Tier-4 NestJS module for trainer_account/account_notifications. */
@Module({
  controllers: [
    TrainerAccountNotificationsQueryController,
    TrainerAccountNotificationsCommandController,
  ],
  providers: [
    TrainerAccountNotificationsReadRepository,
    TrainerAccountNotificationsWriteRepository,
    TrainerAccountNotificationsQueryService,
    TrainerAccountNotificationsOrchestratorService,
  ],
})
export class AccountNotificationsModule {}
