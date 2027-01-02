// RESPONSIBILITY: Provides standalone offline dependency harness for billing-plans-management tests (Rule 0I Gate 4).
// FLOW: Unit & Contract specs -> createPlansTestHarness() -> zero live DB/Redis required.

import { SuperadminBillingPlansCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-controllers/superadmin-billing-plans-command.controller';
import { SuperadminBillingPlansQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-controllers/superadmin-billing-plans-query.controller';
import { SuperadminBillingPlanUpgradesService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plan-upgrades.service';
import { SuperadminBillingPlansOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plans-orchestrator.service';
import { SuperadminBillingPlansQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plans-query.service';

import type { SuperadminBillingPlansLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-lifecycle.repository';
import type { SuperadminBillingPlansReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-read.repository';
import type { SuperadminBillingPlansWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-write.repository';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { DataSource, EntityManager } from 'typeorm';

/** Typed mock harness returned for standalone offline unit/contract tests. */
export interface PlansTestHarness {
  readRepo: { listPlans: jest.Mock; findById: jest.Mock; fetchBusinessControls: jest.Mock };
  writeRepo: { create: jest.Mock; update: jest.Mock };
  lifecycleRepo: { archive: jest.Mock; softDelete: jest.Mock };
  unitOfWork: { execute: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
  queryService: SuperadminBillingPlansQueryService;
  orchestrator: SuperadminBillingPlansOrchestratorService;
  upgradesService: { listUpgradeRequests: jest.Mock; approveUpgradeRequest: jest.Mock; rejectUpgradeRequest: jest.Mock };
  queryController: SuperadminBillingPlansQueryController;
  commandController: SuperadminBillingPlansCommandController;
}

/** Builds isolated controllers + services with typed Jest mocks. */
export function createPlansTestHarness(): PlansTestHarness {
  const readRepo = { listPlans: jest.fn(), findById: jest.fn(), fetchBusinessControls: jest.fn() };
  const writeRepo = { create: jest.fn(), update: jest.fn() };
  const lifecycleRepo = { archive: jest.fn(), softDelete: jest.fn() };
  const fakeManager = { query: jest.fn() } as unknown as EntityManager;
  const unitOfWork = {
    execute: jest.fn(
      async (_ds: DataSource, work: (s: { manager: EntityManager }) => Promise<unknown>) =>
        work({ manager: fakeManager }),
    ),
  };
  const idempotency = {
    executeOnce: jest.fn(
      async (
        _input: unknown,
        action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>,
      ) => {
        const res = await action();
        return { replayed: false, statusCode: res.statusCode, body: res.body };
      },
    ),
  };
  const masterDb = { getDataSource: jest.fn().mockResolvedValue({} as DataSource) };
  const queryService = new SuperadminBillingPlansQueryService(
    readRepo as unknown as SuperadminBillingPlansReadRepository,
  );
  const orchestrator = new SuperadminBillingPlansOrchestratorService(
    masterDb as unknown as MasterDataSourceProvider,
    unitOfWork as unknown as UnitOfWorkService,
    idempotency as unknown as IdempotencyService,
    writeRepo as unknown as SuperadminBillingPlansWriteRepository,
    lifecycleRepo as unknown as SuperadminBillingPlansLifecycleRepository,
  );
  const upgradesService = {
    listUpgradeRequests: jest.fn().mockResolvedValue([]),
    approveUpgradeRequest: jest.fn(),
    rejectUpgradeRequest: jest.fn(),
  };
  return {
    readRepo,
    writeRepo,
    lifecycleRepo,
    unitOfWork,
    idempotency,
    queryService,
    orchestrator,
    upgradesService,
    queryController: new SuperadminBillingPlansQueryController(
      queryService,
      upgradesService as unknown as SuperadminBillingPlanUpgradesService,
    ),
    commandController: new SuperadminBillingPlansCommandController(
      orchestrator,
      upgradesService as unknown as SuperadminBillingPlanUpgradesService,
    ),
  };
}
