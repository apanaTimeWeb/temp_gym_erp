// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-affiliates/affiliates-management (Rule 0A.2).
// FLOW: SuperadminAffiliatesModule imports AffiliatesManagementModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminAffiliatesManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-controllers/superadmin-affiliates-management-command.controller';
import { SuperadminAffiliatesManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-controllers/superadmin-affiliates-management-query.controller';
import { SuperadminAffiliatesManagementPayoutRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-payout.repository';
import { SuperadminAffiliatesManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-read.repository';
import { SuperadminAffiliatesManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-write.repository';
import { SuperadminAffiliatesManagementCryptoService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-crypto.service';
import { SuperadminAffiliatesManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-orchestrator.service';
import { SuperadminAffiliatesManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-query.service';

/** Autonomous sub-module owning /superadmin/affiliates* CRUD, status, and payout disbursement routes. */
@Module({
  controllers: [
    SuperadminAffiliatesManagementQueryController,
    SuperadminAffiliatesManagementCommandController,
  ],
  providers: [
    SuperadminAffiliatesManagementReadRepository,
    SuperadminAffiliatesManagementWriteRepository,
    SuperadminAffiliatesManagementPayoutRepository,
    SuperadminAffiliatesManagementCryptoService,
    SuperadminAffiliatesManagementQueryService,
    SuperadminAffiliatesManagementOrchestratorService,
  ],
})
export class AffiliatesManagementModule {}
