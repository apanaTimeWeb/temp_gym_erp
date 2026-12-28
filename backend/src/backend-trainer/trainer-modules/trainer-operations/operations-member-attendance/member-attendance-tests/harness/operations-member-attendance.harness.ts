// RESPONSIBILITY: Standalone NestJS DI harness bootstrapping OperationsMemberAttendanceModule offline with mocked host contracts (14-Gate #8).
// FLOW: Test/local verification -> createMemberAttendanceHarness -> isolated QueryService + OrchestratorService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { OperationsMemberAttendanceModule } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/operations-member-attendance.module';

import type { TestingModule } from '@nestjs/testing';

export interface MemberAttendanceHarnessDeps {
  tenantContext: Partial<TenantContextService>;
  tenantDbManager: Partial<TenantDataSourceManagerService>;
  unitOfWork: Partial<UnitOfWorkService>;
  idempotency: Partial<IdempotencyService>;
}

/** Builds an isolated TestingModule without requiring live PG, Redis, or sibling feature modules. */
export async function createMemberAttendanceHarness(deps: MemberAttendanceHarnessDeps): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [OperationsMemberAttendanceModule],
  })
    .overrideProvider(TenantContextService)
    .useValue(deps.tenantContext)
    .overrideProvider(TenantDataSourceManagerService)
    .useValue(deps.tenantDbManager)
    .overrideProvider(UnitOfWorkService)
    .useValue(deps.unitOfWork)
    .overrideProvider(IdempotencyService)
    .useValue(deps.idempotency)
    .compile();
}
