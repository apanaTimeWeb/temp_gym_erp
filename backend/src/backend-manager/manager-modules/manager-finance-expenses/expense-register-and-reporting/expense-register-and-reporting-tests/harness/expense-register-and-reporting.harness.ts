// RESPONSIBILITY: Standalone NestJS test harness factory for expense-register-and-reporting (Gate 8).
// FLOW: Jest unit specs / offline harness -> instantiates controllers + services with mocked core slots.

import { ManagerExpenseRegisterAndReportingCommandController } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-controllers/manager-expense-register-and-reporting-command.controller';
import { ManagerExpenseRegisterAndReportingQueryController } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-controllers/manager-expense-register-and-reporting-query.controller';
import { ManagerExpenseRegisterAndReportingReadRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-repositories/manager-expense-register-and-reporting-read.repository';
import { ManagerExpenseRegisterAndReportingWriteRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-repositories/manager-expense-register-and-reporting-write.repository';
import { ManagerExpenseRegisterAndReportingOrchestratorService } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-services/manager-expense-register-and-reporting-orchestrator.service';
import { ManagerExpenseRegisterAndReportingQueryService } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-services/manager-expense-register-and-reporting-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

export interface ExpenseRegisterHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  tenantDbManager: jest.Mocked<Pick<TenantDataSourceManagerService, 'getCurrentTenantDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  readRepo: jest.Mocked<ManagerExpenseRegisterAndReportingReadRepository>;
  writeRepo: jest.Mocked<ManagerExpenseRegisterAndReportingWriteRepository>;
}

/** Instantiates isolated expense controllers and services. */
export function createExpenseRegisterTestHarness(deps: ExpenseRegisterHarnessDeps): {
  queryService: ManagerExpenseRegisterAndReportingQueryService;
  orchestrator: ManagerExpenseRegisterAndReportingOrchestratorService;
  queryController: ManagerExpenseRegisterAndReportingQueryController;
  commandController: ManagerExpenseRegisterAndReportingCommandController;
} {
  const queryService = new ManagerExpenseRegisterAndReportingQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
  );
  const orchestrator = new ManagerExpenseRegisterAndReportingOrchestratorService(
    deps.tenantContext as unknown as TenantContextService,
    deps.tenantDbManager as unknown as TenantDataSourceManagerService,
    deps.unitOfWork as unknown as UnitOfWorkService,
    deps.idempotency as unknown as IdempotencyService,
    deps.readRepo,
    deps.writeRepo,
    queryService,
  );
  return {
    queryService,
    orchestrator,
    queryController: new ManagerExpenseRegisterAndReportingQueryController(queryService),
    commandController: new ManagerExpenseRegisterAndReportingCommandController(orchestrator),
  };
}
