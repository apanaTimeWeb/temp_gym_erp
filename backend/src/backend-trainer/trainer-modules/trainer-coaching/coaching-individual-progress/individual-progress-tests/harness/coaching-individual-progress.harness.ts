// RESPONSIBILITY: Offline NestJS testing harness factory for coaching-individual-progress (14-Gate Freeze #8).
// FLOW: Unit specs -> createIndividualProgressHarness() -> isolated Nest providers with mocked host core slots.

import { Test } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerProgressCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-controllers/trainer-coaching-individual-progress-command.controller';
import { TrainerProgressQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-controllers/trainer-coaching-individual-progress-query.controller';
import { TrainerProgressReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-repositories/trainer-coaching-individual-progress-read.repository';
import { TrainerProgressWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-repositories/trainer-coaching-individual-progress-write.repository';
import { TrainerProgressOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-services/trainer-coaching-individual-progress-orchestrator.service';
import { TrainerProgressQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-services/trainer-coaching-individual-progress-query.service';
import {
  HARNESS_PROG_ACTOR_ID,
  HARNESS_PROG_BRANCH_ID,
  HARNESS_PROG_GYM_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-tests/harness/coaching-individual-progress.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyExecutionInput } from '@/infrastructure/redis/idempotency.service';
import type { TestingModule } from '@nestjs/testing';
import type { DataSource, EntityManager } from 'typeorm';

export interface IndividualProgressHarness {
  moduleRef: TestingModule;
  actor: AuthenticatedActor;
  readRepo: jest.Mocked<TrainerProgressReadRepository>;
  writeRepo: jest.Mocked<TrainerProgressWriteRepository>;
  encryption: { encrypt: jest.Mock; decrypt: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
}

export async function createIndividualProgressHarness(): Promise<IndividualProgressHarness> {
  const actor: AuthenticatedActor = {
    userId: HARNESS_PROG_ACTOR_ID,
    role: UserRole.TRAINER,
    deviceSessionId: '00000000-0000-4000-8000-000000000099',
    permVersion: 1,
  };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn(),
    findAssignedMembers: jest.fn(),
    findAuthorizedMember: jest.fn(),
    findEntriesForMember: jest.fn(),
    findSummaryRows: jest.fn(),
    findEntryById: jest.fn(),
  } as unknown as jest.Mocked<TrainerProgressReadRepository>;
  const writeRepo = {
    insertEntry: jest.fn(),
    updateEntry: jest.fn(),
    softDeleteEntry: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<TrainerProgressWriteRepository>;
  const encryption = {
    encrypt: jest.fn((plain: string) => `enc:${plain}`),
    decrypt: jest.fn((cipher: string) => cipher.replace(/^enc:/, '')),
  };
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
    getGymId: jest.fn(() => HARNESS_PROG_GYM_ID),
    getTenantScope: jest.fn(() => ({ gymId: HARNESS_PROG_GYM_ID, branchId: HARNESS_PROG_BRANCH_ID })),
    getRequestId: jest.fn(() => '00000000-0000-4000-8000-000000001001'),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [TrainerProgressQueryController, TrainerProgressCommandController],
    providers: [
      TrainerProgressQueryService,
      TrainerProgressOrchestratorService,
      { provide: TenantDataSourceManagerService, useValue: tenantDbManager },
      { provide: TrainerProgressReadRepository, useValue: readRepo },
      { provide: TrainerProgressWriteRepository, useValue: writeRepo },
      { provide: AesEncryptionService, useValue: encryption },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: TenantContextService, useValue: tenantContext },
    ],
  }).compile();

  return { moduleRef, actor, readRepo, writeRepo, encryption, idempotency };
}
