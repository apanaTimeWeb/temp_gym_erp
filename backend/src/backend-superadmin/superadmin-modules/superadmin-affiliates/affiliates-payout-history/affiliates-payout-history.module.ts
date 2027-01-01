// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-affiliates/affiliates-payout-history (Rule 0A.2).
// FLOW: SuperadminAffiliatesModule imports AffiliatesPayoutHistoryModule BEFORE AffiliatesManagementModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminAffiliatesPayoutHistoryQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-controllers/superadmin-affiliates-payout-history-query.controller';
import { SuperadminAffiliatesPayoutHistoryReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-repositories/superadmin-affiliates-payout-history-read.repository';
import { SuperadminAffiliatesPayoutHistoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-services/superadmin-affiliates-payout-history-query.service';

/** Autonomous read-only sub-module owning GET /superadmin/affiliates/payout-history. */
@Module({
  controllers: [SuperadminAffiliatesPayoutHistoryQueryController],
  providers: [
    SuperadminAffiliatesPayoutHistoryReadRepository,
    SuperadminAffiliatesPayoutHistoryQueryService,
  ],
})
export class AffiliatesPayoutHistoryModule {}
