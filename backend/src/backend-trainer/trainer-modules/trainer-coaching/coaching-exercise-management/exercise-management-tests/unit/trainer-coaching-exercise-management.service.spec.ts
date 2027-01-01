// RESPONSIBILITY: Unit regression tests verifying exercise CRUD, duplicate 409, difficulty enum normalization, soft-delete data: null, and idempotency replay (Rule 101).
// FLOW: Standalone harness -> QueryService / Orchestrator / Controllers -> asserted SQL and envelopes.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { TRAINER_EXERCISE_EVENTS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';
import { TrainerExerciseCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-controllers/trainer-coaching-exercise-management-command.controller';
import { TrainerExerciseQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-controllers/trainer-coaching-exercise-management-query.controller';
import {
  TrainerExerciseDuplicateNameException,
  TrainerExerciseInvalidDifficultyException,
  TrainerExerciseNotFoundException,
  TrainerExerciseUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-exceptions/trainer-coaching-exercise-management.exceptions';
import { TrainerExerciseOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-services/trainer-coaching-exercise-management-orchestrator.service';
import { TrainerExerciseQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-services/trainer-coaching-exercise-management-query.service';
import { createTrainerExerciseTestHarness } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-tests/harness/coaching-exercise-management.harness';
import {
  HARNESS_EX_BRANCH_ID,
  HARNESS_EX_GYM_ID,
  HARNESS_EX_ID,
  HARNESS_EX_USER_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-tests/harness/coaching-exercise-management.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyExecutionInput, IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import type { Response } from 'express';

const TEST_REQ_ID = '550e8400-e29b-41d4-a716-446655440061';
const TEST_IDEM_KEY = '550e8400-e29b-41d4-a716-446655440062';
const TEST_ACTOR: AuthenticatedActor = { userId: HARNESS_EX_USER_ID, role: UserRole.TRAINER, deviceSessionId: '44444444-4444-4444-8444-444444444444', permVersion: 1 };

const EX_ROW = {
  id: HARNESS_EX_ID, name: 'Barbell Squat', muscle_group: 'Quadriceps', muscle_groups: ['Quadriceps'],
  equipment: 'Barbell', difficulty: 'INTERMEDIATE', category: 'Strength', instructions: 'Brace core.', deleted_at: null,
};

interface HarnessCtx {
  queryService: TrainerExerciseQueryService;
  orchestrator: TrainerExerciseOrchestratorService;
  queryController: TrainerExerciseQueryController;
  commandController: TrainerExerciseCommandController;
  readQueryMock: jest.Mock;
  txQueryMock: jest.Mock;
  insertMock: jest.Mock;
}

async function buildHarness(replayed = false): Promise<HarnessCtx> {
  const readQueryMock = jest.fn();
  const txQueryMock = jest.fn();
  const insertMock = jest.fn().mockResolvedValue(undefined);
  const txManager = { query: txQueryMock, getRepository: jest.fn(() => ({ insert: insertMock })) };
  const idempotencyMock = jest.fn(
    async <T extends Record<string, unknown>>(_in: IdempotencyExecutionInput, action: () => Promise<{ statusCode: number; body: T }>): Promise<IdempotencyResult<T>> => {
      const result = await action();
      return { replayed, statusCode: result.statusCode, body: result.body };
    },
  );
  const moduleRef = await createTrainerExerciseTestHarness({
    tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager: { query: readQueryMock } }) },
    tenantContext: {
      getGymId: jest.fn(() => HARNESS_EX_GYM_ID),
      getTenantScope: jest.fn(() => ({ gymId: HARNESS_EX_GYM_ID, branchId: HARNESS_EX_BRANCH_ID })),
      getRequestId: jest.fn(() => TEST_REQ_ID),
    },
    unitOfWork: {
      execute: (async <T>(_ds: unknown, work: (session: { manager: unknown; onAfterCommit: () => void }) => Promise<T>): Promise<T> =>
        work({ manager: txManager, onAfterCommit: jest.fn() })) as never,
    },
    idempotency: { executeOnce: idempotencyMock as never },
  });
  return {
    queryService: moduleRef.get(TrainerExerciseQueryService),
    orchestrator: moduleRef.get(TrainerExerciseOrchestratorService),
    queryController: moduleRef.get(TrainerExerciseQueryController),
    commandController: moduleRef.get(TrainerExerciseCommandController),
    readQueryMock, txQueryMock, insertMock,
  };
}

describe('TrainerCoachingExerciseManagement — Service & Orchestrator', () => {
  it('lists paginated exercises mapped to FE UI difficulty label', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock.mockResolvedValueOnce([{ total: 1 }]).mockResolvedValueOnce([EX_ROW]);
    const res = await ctx.queryService.listExercises({ page: 1, limit: 10, category: 'All', sortBy: 'name', sortDirection: 'asc', format: 'json' });
    expect(res.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false });
    expect(res.data.exercises[0]?.difficulty).toBe('Intermediate');
  });

  it('creates exercise, emits outbox/audit, and returns 201 + IDEMPOTENCY_HIT on replay', async () => {
    const ctx = await buildHarness(true);
    ctx.readQueryMock.mockResolvedValueOnce([]);
    ctx.txQueryMock.mockResolvedValueOnce([EX_ROW]);
    const resStub = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const env = await ctx.commandController.createExercise(
      TEST_ACTOR, { name: '<b>Barbell Squat</b>', muscle: 'Quadriceps', difficulty: 'Intermediate', equipment: 'Barbell' }, TEST_IDEM_KEY, undefined, resStub,
    );
    expect(env.data.name).toBe('Barbell Squat');
    expect(resStub.status).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(resStub.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    expect((ctx.insertMock.mock.calls[0]?.[0] as Record<string, unknown>)['eventName']).toBe(TRAINER_EXERCISE_EVENTS.CREATED);
  });

  it('rejects duplicate active name with 409 and invalid difficulty with 400', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock.mockResolvedValueOnce([{ '?column?': 1 }]);
    await expect(ctx.orchestrator.createExercise(TEST_ACTOR, { name: 'Barbell Squat', muscle: 'Quadriceps', difficulty: 'Beginner' }, TEST_IDEM_KEY)).rejects.toThrow(TrainerExerciseDuplicateNameException);
    await expect(ctx.orchestrator.createExercise(TEST_ACTOR, { name: 'Lunge', muscle: 'Legs', difficulty: 'EXTREME' }, TEST_IDEM_KEY)).rejects.toThrow(TrainerExerciseInvalidDifficultyException);
  });

  it('soft-deletes exercise returning data: null and throws 404 when missing', async () => {
    const ctx = await buildHarness();
    ctx.txQueryMock.mockResolvedValueOnce([{ id: HARNESS_EX_ID }]);
    const resStub = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const env = await ctx.commandController.deleteExercise(TEST_ACTOR, HARNESS_EX_ID, TEST_IDEM_KEY, undefined, resStub);
    expect(env.data).toBeNull();
    expect(ctx.txQueryMock.mock.calls[0]?.[0]).not.toContain('DELETE FROM');

    ctx.txQueryMock.mockResolvedValueOnce([]);
    await expect(ctx.orchestrator.deleteExercise(TEST_ACTOR, HARNESS_EX_ID, TEST_IDEM_KEY)).rejects.toThrow(TrainerExerciseNotFoundException);
  });

  it('rejects missing actor with 401', async () => {
    const ctx = await buildHarness();
    await expect(ctx.queryController.listExercises(undefined, { page: 1, limit: 10, category: 'All', sortBy: 'name', sortDirection: 'asc', format: 'json' })).rejects.toThrow(TrainerExerciseUnauthenticatedException);
  });

  it('escapes PostgreSQL LIKE wildcards in exercise search queries (Rule 92)', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock.mockResolvedValueOnce([{ total: 0 }]);
    await ctx.queryService.listExercises({ page: 1, limit: 10, search: '50%_leg\\press', category: 'All', sortBy: 'name', sortDirection: 'asc', format: 'json' });
    const countSql = String(ctx.readQueryMock.mock.calls[0]?.[0] ?? '');
    const countParams = ctx.readQueryMock.mock.calls[0]?.[1] as unknown[];
    expect(countSql).toContain("ESCAPE '\\'");
    expect(countParams[1]).toBe('%50\\%\\_leg\\\\press%');
  });
});
