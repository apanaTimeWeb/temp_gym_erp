// RESPONSIBILITY: Autonomous NestJS module registering payroll-and-ledger controllers, services, and 3 concern-split repos (Rules 0A.2, 0E).
// FLOW: ManagerStaffHrModule imports PayrollAndLedgerModule -> mounts /api/v1/manager/hr/{payrolls,summary,ledger}/*

import { Module } from '@nestjs/common';

import { ManagerPayrollAndLedgerCommandController } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-controllers/manager-payroll-and-ledger-command.controller';
import { ManagerPayrollAndLedgerQueryController } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-controllers/manager-payroll-and-ledger-query.controller';
import { ManagerPayrollAndLedgerLedgerWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-ledger-write.repository';
import { ManagerPayrollAndLedgerPayrollWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-payroll-write.repository';
import { ManagerPayrollAndLedgerReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-read.repository';
import { ManagerPayrollAndLedgerCalculationService } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-services/manager-payroll-and-ledger-calculation.service';
import { ManagerPayrollAndLedgerOrchestratorService } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-services/manager-payroll-and-ledger-orchestrator.service';
import { ManagerPayrollAndLedgerQueryService } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-services/manager-payroll-and-ledger-query.service';

/** Autonomous payroll-and-ledger sub-module with zero .forRoot() calls and zero sibling imports. */
@Module({
  controllers: [
    ManagerPayrollAndLedgerQueryController,
    ManagerPayrollAndLedgerCommandController,
  ],
  providers: [
    ManagerPayrollAndLedgerReadRepository,
    ManagerPayrollAndLedgerPayrollWriteRepository,
    ManagerPayrollAndLedgerLedgerWriteRepository,
    ManagerPayrollAndLedgerQueryService,
    ManagerPayrollAndLedgerCalculationService,
    ManagerPayrollAndLedgerOrchestratorService,
  ],
})
export class PayrollAndLedgerModule {}
