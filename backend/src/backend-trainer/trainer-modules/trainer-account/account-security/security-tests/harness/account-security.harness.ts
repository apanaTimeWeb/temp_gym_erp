// RESPONSIBILITY: Standalone NestJS testing module builder for account-security without host monolith bootstrap (Rule 0A.2, 14-Gate #8).
// FLOW: Unit/contract specs -> createAccountSecurityTestHarness() -> isolated providers & controllers.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerAccountSecurityCommandController } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-controllers/trainer-account-security-command.controller';
import { TrainerAccountSecurityQueryController } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-controllers/trainer-account-security-query.controller';
import { TrainerAccountSecurityReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-repositories/trainer-account-security-read.repository';
import { TrainerAccountSecurityWriteRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-repositories/trainer-account-security-write.repository';
import { TrainerAccountSecurityCryptoService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-crypto.service';
import { TrainerAccountSecurityOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-orchestrator.service';
import { TrainerAccountSecurityQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface AccountSecurityHarnessOverrides {
  masterDb: Partial<MasterDataSourceProvider>;
  tenantContext: Partial<TenantContextService>;
  unitOfWork: Partial<UnitOfWorkService>;
  idempotency: Partial<IdempotencyService>;
}

/** Compiles an isolated NestJS TestingModule containing ONLY account-security components and stubbed host slots. */
export async function createAccountSecurityTestHarness(
  overrides: AccountSecurityHarnessOverrides,
): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [
      TrainerAccountSecurityQueryController,
      TrainerAccountSecurityCommandController,
    ],
    providers: [
      TrainerAccountSecurityReadRepository,
      TrainerAccountSecurityWriteRepository,
      TrainerAccountSecurityCryptoService,
      TrainerAccountSecurityQueryService,
      TrainerAccountSecurityOrchestratorService,
      { provide: MasterDataSourceProvider, useValue: overrides.masterDb },
      { provide: TenantContextService, useValue: overrides.tenantContext },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork },
      { provide: IdempotencyService, useValue: overrides.idempotency },
    ],
  }).compile();
}
