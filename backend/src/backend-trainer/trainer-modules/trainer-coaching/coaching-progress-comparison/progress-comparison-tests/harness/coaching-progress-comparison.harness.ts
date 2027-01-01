// RESPONSIBILITY: Offline NestJS testing harness factory for coaching-progress-comparison (14-Gate Freeze #8).
// FLOW: Unit specs -> createComparisonHarness() -> isolated Nest providers with mocked host core slots.

import { Test } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TrainerComparisonQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-controllers/trainer-coaching-progress-comparison-query.controller';
import { TrainerComparisonReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-repositories/trainer-coaching-progress-comparison-read.repository';
import { TrainerComparisonQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-services/trainer-coaching-progress-comparison-query.service';
import {
  HARNESS_COMP_ACTOR_ID,
  HARNESS_COMP_BRANCH_ID,
  HARNESS_COMP_GYM_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-tests/harness/coaching-progress-comparison.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TestingModule } from '@nestjs/testing';

export interface ComparisonHarness {
  moduleRef: TestingModule;
  actor: AuthenticatedActor;
  readRepo: jest.Mocked<TrainerComparisonReadRepository>;
}

export async function createComparisonHarness(): Promise<ComparisonHarness> {
  const actor: AuthenticatedActor = {
    userId: HARNESS_COMP_ACTOR_ID,
    role: UserRole.TRAINER,
    deviceSessionId: '00000000-0000-4000-8000-000000000099',
    permVersion: 1,
  };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn(),
    findAssignedMembers: jest.fn(),
    findAuthorizedMembersByIds: jest.fn(),
    findLogsForMembers: jest.fn(),
  } as unknown as jest.Mocked<TrainerComparisonReadRepository>;
  const tenantContext = {
    getGymId: jest.fn(() => HARNESS_COMP_GYM_ID),
    getTenantScope: jest.fn(() => ({ gymId: HARNESS_COMP_GYM_ID, branchId: HARNESS_COMP_BRANCH_ID })),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [TrainerComparisonQueryController],
    providers: [
      TrainerComparisonQueryService,
      { provide: TrainerComparisonReadRepository, useValue: readRepo },
      { provide: TenantContextService, useValue: tenantContext },
    ],
  }).compile();

  return { moduleRef, actor, readRepo };
}
