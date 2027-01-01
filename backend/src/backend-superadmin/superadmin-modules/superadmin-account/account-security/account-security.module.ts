// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-account/account-security (Rule 0A.2).
// FLOW: SuperadminAccountModule imports AccountSecurityModule (zero unnecessary exports).

import { Module } from '@nestjs/common';

import { SuperadminAccountSecurityCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-controllers/superadmin-account-security-command.controller';
import { SuperadminAccountSecurityQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-controllers/superadmin-account-security-query.controller';
import { SuperadminAccountSecurityReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-repositories/superadmin-account-security-read.repository';
import { SuperadminAccountSecurityWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-repositories/superadmin-account-security-write.repository';
import { SuperadminAccountSecurityCryptoService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-services/superadmin-account-security-crypto.service';
import { SuperadminAccountSecurityOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-services/superadmin-account-security-orchestrator.service';

/** Autonomous sub-module owning GET /superadmin/profile/security, PATCH /superadmin/profile/password, and PATCH /superadmin/profile/2fa. */
@Module({
  controllers: [
    SuperadminAccountSecurityQueryController,
    SuperadminAccountSecurityCommandController,
  ],
  providers: [
    SuperadminAccountSecurityReadRepository,
    SuperadminAccountSecurityWriteRepository,
    SuperadminAccountSecurityCryptoService,
    SuperadminAccountSecurityOrchestratorService,
  ],
})
export class AccountSecurityModule {}
