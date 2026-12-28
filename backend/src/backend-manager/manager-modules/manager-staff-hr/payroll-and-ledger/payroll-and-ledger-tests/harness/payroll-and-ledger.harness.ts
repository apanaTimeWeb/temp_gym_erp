// RESPONSIBILITY: Standalone NestJS test harness factory for payroll-and-ledger (Gate 8).
// FLOW: Jest unit specs -> instantiates query/command controllers & services with mocked infra.

import { ManagerPayrollAndLedgerCommandController } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-controllers/manager-payroll-and-ledger-command.controller';
import { ManagerPayrollAndLedgerQueryController } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-controllers/manager-payroll-and-ledger-query.controller';
import { ManagerPayrollAndLedgerLedgerWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-ledger-write.repository';
import { ManagerPayrollAndLedgerPayrollWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-payroll-write.repository';
import { ManagerPayrollAndLedgerReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-read.repository';
import { ManagerPayrollAndLedgerOrchestratorService } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-services/manager-payroll-and-ledger-orchestrator.service';
import { ManagerPayrollAndLedgerQueryService } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-services/manager-payroll-and-ledger-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

export interface PayrollLedgerHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  tenantDbManager: jest.Mocked<Pick<TenantDataSourceManagerService, 'getCurrentTenantDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  readRepo: jest.Mocked<ManagerPayrollAndLedgerReadRepository>;
  payrollWriteRepo: jest.Mocked<ManagerPayrollAndLedgerPayrollWriteRepository>;
  ledgerWriteRepo: jest.Mocked<ManagerPayrollAndLedgerLedgerWriteRepository>;
}

export function createPayrollLedgerTestHarness(deps: PayrollLedgerHarnessDeps): {
  queryService: ManagerPayrollAndLedgerQueryService;
  orchestrator: ManagerPayrollAndLedgerOrchestratorService;
  queryController: ManagerPayrollAndLedgerQueryController;
  commandController: ManagerPayrollAndLedgerCommandController;
} {
  const queryService = new ManagerPayrollAndLedgerQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
  );
  const orchestrator = new ManagerPayrollAndLedgerOrchestratorService(
    deps.tenantContext as unknown as TenantContextService,
    deps.tenantDbManager as unknown as TenantDataSourceManagerService,
    deps.unitOfWork as unknown as UnitOfWorkService,
    deps.idempotency as unknown as IdempotencyService,
    deps.readRepo,
    deps.payrollWriteRepo,
    deps.ledgerWriteRepo,
  );
  return {
    queryService,
    orchestrator,
    queryController: new ManagerPayrollAndLedgerQueryController(queryService),
    commandController: new ManagerPayrollAndLedgerCommandController(orchestrator),
  };
}
