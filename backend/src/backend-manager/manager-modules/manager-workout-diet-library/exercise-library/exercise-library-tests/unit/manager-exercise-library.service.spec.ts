// RESPONSIBILITY: Behavioral unit tests for exercise-library CRUD, duplicate name 409, cache bump & error honesty (Rules 39, 41, 103, 106).
import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  ExerciseDuplicateNameException,
  ExerciseInvalidIdException,
  ExerciseNotFoundException,
  ExerciseQueryFailedException,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-exceptions/manager-exercise-library.exceptions';
import { ExerciseDifficulty } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';
import { createExerciseLibraryHarness } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-tests/harness/exercise-library.harness';
import {
  buildSeededExerciseEntity,
  HARNESS_ACTOR_ID,
  HARNESS_EXERCISE_ID,
  HARNESS_GYM_ID,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-tests/harness/exercise-library.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = { userId: HARNESS_ACTOR_ID, role: UserRole.MANAGER, deviceSessionId: '88888888-8888-4888-8888-888888888888', permVersion: 1 };
const IDEM_KEY = '99999999-9999-4999-8999-999999999999';

describe('ManagerExerciseLibrary', () => {
  it('lists exercises wrapped in { exercises, total } and surfaces DB errors as 500', async () => {
    const h = await createExerciseLibraryHarness();
    h.readRepo.findPaginated.mockResolvedValueOnce({ entities: [buildSeededExerciseEntity()], total: 1 });
    const res = await h.queryService.findAllExercises({ page: 1, limit: 10, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(expect.objectContaining({ gymId: HARNESS_GYM_ID }));
    expect(res.data.exercises[0]?.muscleGroup).toEqual(['Quads', 'Glutes']);

    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG timeout'));
    await expect(h.queryService.findAllExercises({ page: 1, limit: 10, format: 'json' })).rejects.toThrow(ExerciseQueryFailedException);
  });

  it('rejects malformed UUID (400) and missing exercise (404)', async () => {
    const h = await createExerciseLibraryHarness();
    await expect(h.queryService.findExerciseByIdOrThrow('bad')).rejects.toThrow(ExerciseInvalidIdException);
    h.readRepo.findById.mockResolvedValueOnce(null);
    await expect(h.queryService.findExerciseByIdOrThrow(HARNESS_EXERCISE_ID)).rejects.toThrow(ExerciseNotFoundException);
  });

  it('creates, updates, soft-deletes & maps PG 23505 duplicate name to 409', async () => {
    const h = await createExerciseLibraryHarness();
    h.writeRepo.insertExercise.mockRejectedValueOnce({ code: '23505' });
    await expect(h.orchestrator.createExercise(ACTOR, { name: 'Barbell Squat', muscleGroup: ['Quads'] }, IDEM_KEY)).rejects.toThrow(ExerciseDuplicateNameException);

    h.writeRepo.insertExercise.mockResolvedValueOnce(HARNESS_EXERCISE_ID);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededExerciseEntity());
    const created = await h.orchestrator.createExercise(ACTOR, { name: 'Barbell Squat', muscleGroup: ['Quads', 'Glutes'], difficulty: ExerciseDifficulty.INTERMEDIATE }, IDEM_KEY);
    expect(created.statusCode).toBe(HttpStatus.CREATED);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededExerciseEntity());
    h.writeRepo.updateExerciseById.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededExerciseEntity({ difficulty: ExerciseDifficulty.ADVANCED }));
    const updated = await h.orchestrator.updateExercise(ACTOR, HARNESS_EXERCISE_ID, { difficulty: ExerciseDifficulty.ADVANCED }, IDEM_KEY);
    expect(updated.body.data.difficulty).toBe(ExerciseDifficulty.ADVANCED);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededExerciseEntity());
    h.writeRepo.softDeleteById.mockResolvedValueOnce(1);
    const deleted = await h.orchestrator.deleteExercise(ACTOR, HARNESS_EXERCISE_ID, IDEM_KEY);
    expect(deleted.body.data).toEqual({ id: HARNESS_EXERCISE_ID });
    expect(h.redisCache.set).toHaveBeenCalledTimes(3);
  });
});
