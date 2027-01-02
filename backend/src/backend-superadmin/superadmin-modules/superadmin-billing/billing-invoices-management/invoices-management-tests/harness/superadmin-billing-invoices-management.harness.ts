// RESPONSIBILITY: Provides standalone offline dependency harness for billing-invoices-management tests (Rule 0I Gate 4).
// FLOW: Unit & Contract specs -> createInvoicesTestHarness() -> zero live DB/Redis/S3 required.

import { SuperadminBillingInvoicesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-controllers/superadmin-billing-invoices-command.controller';
import { SuperadminBillingInvoicesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-controllers/superadmin-billing-invoices-query.controller';
import { SuperadminBillingInvoicesOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-invoices-orchestrator.service';
import { SuperadminBillingInvoicesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-invoices-query.service';

import type { SuperadminBillingInvoicesReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-read.repository';
import type { SuperadminBillingInvoicesRecoveryReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-recovery-read.repository';
import type { SuperadminBillingInvoicesWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-write.repository';
import type { SuperadminBillingRenewalService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-renewal.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { S3StorageService } from '@/infrastructure/storage/s3-storage.service';
import type { DataSource, EntityManager } from 'typeorm';

/** Typed mock harness returned for standalone offline unit/contract verification. */
export interface InvoicesTestHarness {
  readRepo: {
    listInvoices: jest.Mock;
    listForExport: jest.Mock;
    findById: jest.Mock;
    listTenants: jest.Mock;
  };
  recoveryReadRepo: {
    fetchSummary: jest.Mock;
    fetchRecoveryRows: jest.Mock;
    fetchReconciliationRows: jest.Mock;
    fetchPolicySetting: jest.Mock;
  };
  writeRepo: {
    createManualPayment: jest.Mock;
    queueResend: jest.Mock;
  };
  storage: {
    putBuffer: jest.Mock;
    createPresignedDownloadUrl: jest.Mock;
  };
  unitOfWork: { execute: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
  queryService: SuperadminBillingInvoicesQueryService;
  orchestrator: SuperadminBillingInvoicesOrchestratorService;
  queryController: SuperadminBillingInvoicesQueryController;
  commandController: SuperadminBillingInvoicesCommandController;
}

/** Builds isolated controllers + services with typed Jest mocks for standalone tests. */
export function createInvoicesTestHarness(): InvoicesTestHarness {
  const readRepo = {
    listInvoices: jest.fn(),
    listForExport: jest.fn(),
    findById: jest.fn(),
    listTenants: jest.fn(),
  };
  const recoveryReadRepo = {
    fetchSummary: jest.fn(),
    fetchRecoveryRows: jest.fn(),
    fetchReconciliationRows: jest.fn(),
    fetchPolicySetting: jest.fn(),
  };
  const writeRepo = {
    createManualPayment: jest.fn(),
    queueResend: jest.fn(),
  };
  const storage = {
    putBuffer: jest.fn().mockResolvedValue(undefined),
    createPresignedDownloadUrl: jest
      .fn()
      .mockResolvedValue('https://storage.example.test/signed-file'),
  };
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

  const queryService = new SuperadminBillingInvoicesQueryService(
    readRepo as unknown as SuperadminBillingInvoicesReadRepository,
    recoveryReadRepo as unknown as SuperadminBillingInvoicesRecoveryReadRepository,
    storage as unknown as S3StorageService,
  );
  const orchestrator = new SuperadminBillingInvoicesOrchestratorService(
    masterDb as unknown as MasterDataSourceProvider,
    unitOfWork as unknown as UnitOfWorkService,
    idempotency as unknown as IdempotencyService,
    writeRepo as unknown as SuperadminBillingInvoicesWriteRepository,
  );
  const queryController = new SuperadminBillingInvoicesQueryController(queryService);
  const renewalService = { runRenewals: jest.fn().mockResolvedValue({ scanned: 0, renewed: 0, skipped: 0, invoiceIds: [] }) };
  const commandController = new SuperadminBillingInvoicesCommandController(
    orchestrator,
    renewalService as unknown as SuperadminBillingRenewalService,
  );

  return {
    readRepo,
    recoveryReadRepo,
    writeRepo,
    storage,
    unitOfWork,
    idempotency,
    queryService,
    orchestrator,
    queryController,
    commandController,
  };
}
