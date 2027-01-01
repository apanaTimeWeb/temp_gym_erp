// RESPONSIBILITY: Isolated NestJS test harness wiring assigned-workout-plans with mocked core infra (Gate 8, Rule 112).
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { ManagerAssignedWorkoutPlansReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-repositories/manager-assigned-workout-plans-read.repository';
import { ManagerAssignedWorkoutPlansQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-services/manager-assigned-workout-plans-query.service';
import {
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-tests/harness/assigned-workout-plans.seed';

export interface AssignedWorkoutPlansHarness {
  queryService: ManagerAssignedWorkoutPlansQueryService;
  readRepo: { findPaginated: jest.Mock };
}

export async function createAssignedWorkoutPlansHarness(): Promise<AssignedWorkoutPlansHarness> {
  const readRepo = { findPaginated: jest.fn() };
  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerAssignedWorkoutPlansQueryService,
      { provide: ManagerAssignedWorkoutPlansReadRepository, useValue: readRepo },
      { provide: TenantContextService, useValue: { getGymId: () => HARNESS_GYM_ID, getRequestId: () => HARNESS_REQUEST_ID } },
    ],
  }).compile();

  return {
    queryService: moduleRef.get(ManagerAssignedWorkoutPlansQueryService),
    readRepo,
  };
}
