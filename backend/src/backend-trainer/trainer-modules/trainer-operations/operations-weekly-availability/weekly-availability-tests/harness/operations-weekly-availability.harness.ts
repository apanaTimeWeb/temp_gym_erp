// RESPONSIBILITY: Offline NestJS testing harness factory for operations-weekly-availability (14-Gate Freeze #8).
// FLOW: Unit specs -> createWeeklyAvailabilityHarness() -> isolated Nest providers with mocked host core slots.

import { Test } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerAvailabilityCommandController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-controllers/trainer-operations-weekly-availability-command.controller';
import { TrainerAvailabilityQueryController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-controllers/trainer-operations-weekly-availability-query.controller';
import { TrainerAvailabilityReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-repositories/trainer-operations-weekly-availability-read.repository';
import { TrainerAvailabilityWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-repositories/trainer-operations-weekly-availability-write.repository';
import { TrainerAvailabilityOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-services/trainer-operations-weekly-availability-orchestrator.service';
import { TrainerAvailabilityQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-services/trainer-operations-weekly-availability-query.service';
import {
  HARNESS_AVAIL_ACTOR_ID,
  HARNESS_AVAIL_BRANCH_ID,
  HARNESS_AVAIL_GYM_ID,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-tests/harness/operations-weekly-availability.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyExecutionInput } from '@/infrastructure/redis/idempotency.service';
import type { TestingModule } from '@nestjs/testing';
import type { DataSource, EntityManager } from 'typeorm';

export interface WeeklyAvailabilityHarness {
  moduleRef: TestingModule;
  actor: AuthenticatedActor;
  readRepo: jest.Mocked<TrainerAvailabilityReadRepository>;
  writeRepo: jest.Mocked<TrainerAvailabilityWriteRepository>;
  idempotency: { executeOnce: jest.Mock };
}

export async function createWeeklyAvailabilityHarness(): Promise<WeeklyAvailabilityHarness> {
  const actor: AuthenticatedActor = {
    userId: HARNESS_AVAIL_ACTOR_ID,
    role: UserRole.TRAINER,
    deviceSessionId: '00000000-0000-4000-8000-000000000099',
    permVersion: 1,
  };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn(),
    findAvailabilityForStaff: jest.fn(),
    findLeavesForStaff: jest.fn(),
  } as unknown as jest.Mocked<TrainerAvailabilityReadRepository>;
  const writeRepo = {
    replaceWeeklySlots: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<TrainerAvailabilityWriteRepository>;
  const idempotency = {
    executeOnce: jest.fn(
      async <T>(_input: IdempotencyExecutionInput, handler: () => Promise<{ statusCode: number; body: T }>) => {
        const outcome = await handler();
        return { statusCode: outcome.statusCode, replayed: false, body: outcome.body };
      },
    ),
  };
  const unitOfWork = {
    execute: jest.fn(async <T>(_ds: DataSource, fn: (session: { manager: EntityManager }) => Promise<T>): Promise<T> => fn({ manager: {} as EntityManager })),
  };
  const tenantDbManager = {
    getCurrentTenantDataSource: jest.fn(async () => ({ manager: {} } as unknown as DataSource)),
  };
  const tenantContext = {
    getGymId: jest.fn(() => HARNESS_AVAIL_GYM_ID),
    getTenantScope: jest.fn(() => ({ gymId: HARNESS_AVAIL_GYM_ID, branchId: HARNESS_AVAIL_BRANCH_ID })),
    getRequestId: jest.fn(() => '00000000-0000-4000-8000-000000001201'),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [TrainerAvailabilityQueryController, TrainerAvailabilityCommandController],
    providers: [
      TrainerAvailabilityQueryService,
      TrainerAvailabilityOrchestratorService,
      { provide: TenantDataSourceManagerService, useValue: tenantDbManager },
      { provide: TrainerAvailabilityReadRepository, useValue: readRepo },
      { provide: TrainerAvailabilityWriteRepository, useValue: writeRepo },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: TenantContextService, useValue: tenantContext },
    ],
  }).compile();

  return { moduleRef, actor, readRepo, writeRepo, idempotency };
}
