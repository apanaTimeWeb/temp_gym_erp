// RESPONSIBILITY: Offline NestJS testing harness factory for coaching-sessions (14-Gate Freeze #8).
// FLOW: Unit specs -> createSessionsHarness() -> isolated Nest providers with mocked host core slots.

import { Test } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerSessionCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-controllers/trainer-coaching-sessions-command.controller';
import { TrainerSessionQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-controllers/trainer-coaching-sessions-query.controller';
import { TrainerSessionReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-repositories/trainer-coaching-sessions-read.repository';
import { TrainerSessionWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-repositories/trainer-coaching-sessions-write.repository';
import { TrainerSessionOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-orchestrator.service';
import { TrainerSessionQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-query.service';
import {
  HARNESS_SESSION_ACTOR_ID,
  HARNESS_SESSION_BRANCH_ID,
  HARNESS_SESSION_GYM_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-tests/harness/coaching-sessions.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyExecutionInput } from '@/infrastructure/redis/idempotency.service';
import type { TestingModule } from '@nestjs/testing';
import type { DataSource, EntityManager } from 'typeorm';

export interface SessionsHarness {
  moduleRef: TestingModule;
  actor: AuthenticatedActor;
  readRepo: jest.Mocked<TrainerSessionReadRepository>;
  writeRepo: jest.Mocked<TrainerSessionWriteRepository>;
  idempotency: { executeOnce: jest.Mock };
}

export async function createSessionsHarness(): Promise<SessionsHarness> {
  const actor: AuthenticatedActor = {
    userId: HARNESS_SESSION_ACTOR_ID,
    role: UserRole.TRAINER,
    deviceSessionId: '00000000-0000-4000-8000-000000000099',
    permVersion: 1,
  };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn(),
    findTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    findSessionsForTrainer: jest.fn(),
    findSessionById: jest.fn(),
    hasOverlappingSession: jest.fn(),
    findAssignedMembers: jest.fn(),
    isMemberAssignedToTrainer: jest.fn(),
  } as unknown as jest.Mocked<TrainerSessionReadRepository>;
  const writeRepo = {
    lockTrainerStaffRow: jest.fn().mockResolvedValue(undefined),
    insertSession: jest.fn(),
    updateSession: jest.fn(),
    updateSessionStatus: jest.fn(),
    decrementActivePtAssignment: jest.fn().mockResolvedValue(null),
    cancelSession: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<TrainerSessionWriteRepository>;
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
    getGymId: jest.fn(() => HARNESS_SESSION_GYM_ID),
    getTenantScope: jest.fn(() => ({ gymId: HARNESS_SESSION_GYM_ID, branchId: HARNESS_SESSION_BRANCH_ID })),
    getRequestId: jest.fn(() => '00000000-0000-4000-8000-000000000901'),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [TrainerSessionQueryController, TrainerSessionCommandController],
    providers: [
      TrainerSessionQueryService,
      TrainerSessionOrchestratorService,
      { provide: TenantDataSourceManagerService, useValue: tenantDbManager },
      { provide: TrainerSessionReadRepository, useValue: readRepo },
      { provide: TrainerSessionWriteRepository, useValue: writeRepo },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: TenantContextService, useValue: tenantContext },
    ],
  }).compile();

  return { moduleRef, actor, readRepo, writeRepo, idempotency };
}
