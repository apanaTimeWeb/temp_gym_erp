// RESPONSIBILITY: Pure Tier-3 aggregator module for trainer-earnings domain (Rule 0A.2 Domain Quarantine).
// FLOW: BackendTrainerModule imports TrainerEarningsModule -> mounts EarningsOverviewAndLedgerModule.

import { Module } from '@nestjs/common';

import { EarningsOverviewAndLedgerModule } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/earnings-overview-and-ledger.module';

/** Pure domain aggregator for trainer-earnings (zero business logic in root). */
@Module({
  imports: [EarningsOverviewAndLedgerModule],
  exports: [EarningsOverviewAndLedgerModule],
})
export class TrainerEarningsModule {}
