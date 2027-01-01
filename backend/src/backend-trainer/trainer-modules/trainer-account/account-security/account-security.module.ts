// RESPONSIBILITY: Autonomous NestJS sub-module definition bundling trainer account-security controllers, services, and repositories (Rules 0A.2, 0E, 8).
// FLOW: TrainerAccountModule imports AccountSecurityModule (zero .forRoot() calls — Rule 0E).

import { Module } from '@nestjs/common';

import { TrainerAccountSecurityCommandController } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-controllers/trainer-account-security-command.controller';
import { TrainerAccountSecurityQueryController } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-controllers/trainer-account-security-query.controller';
import { TrainerAccountSecurityReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-repositories/trainer-account-security-read.repository';
import { TrainerAccountSecurityWriteRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-repositories/trainer-account-security-write.repository';
import { TrainerAccountSecurityCryptoService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-crypto.service';
import { TrainerAccountSecurityOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-orchestrator.service';
import { TrainerAccountSecurityQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-query.service';

/** Autonomous Tier-4 NestJS module for trainer_account/account_security. */
@Module({
  controllers: [
    TrainerAccountSecurityQueryController,
    TrainerAccountSecurityCommandController,
  ],
  providers: [
    TrainerAccountSecurityReadRepository,
    TrainerAccountSecurityWriteRepository,
    TrainerAccountSecurityCryptoService,
    TrainerAccountSecurityQueryService,
    TrainerAccountSecurityOrchestratorService,
  ],
})
export class AccountSecurityModule {}
