// RESPONSIBILITY: Autonomous NestJS feature module for trainer earnings overview & ledger (Rules 0A.2, 0E, 0I).
// FLOW: TrainerEarningsModule -> EarningsOverviewAndLedgerModule -> Controllers -> Services -> Repositories.

import { Module } from '@nestjs/common';

import { TrainerEarningsCommandController } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-controllers/trainer-earnings-overview-and-ledger-command.controller';
import { TrainerEarningsQueryController } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-controllers/trainer-earnings-overview-and-ledger-query.controller';
import { TrainerEarningsReadRepository } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-repositories/trainer-earnings-overview-and-ledger-read.repository';
import { TrainerEarningsWriteRepository } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-repositories/trainer-earnings-overview-and-ledger-write.repository';
import { TrainerEarningsOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-services/trainer-earnings-overview-and-ledger-orchestrator.service';
import { TrainerEarningsQueryService } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-services/trainer-earnings-overview-and-ledger-query.service';

/** Autonomous feature module referencing admin-finance payrolls/salary_advances (zero duplicate DDL, 4/7 core slots). */
@Module({
  controllers: [TrainerEarningsQueryController, TrainerEarningsCommandController],
  providers: [
    TrainerEarningsReadRepository,
    TrainerEarningsWriteRepository,
    TrainerEarningsQueryService,
    TrainerEarningsOrchestratorService,
  ],
})
export class EarningsOverviewAndLedgerModule {}
