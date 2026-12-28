// RESPONSIBILITY: Contract tests covering DTO validation, 8-state mocks, RAG markdown, and EN/HI locale parity (Rules 3, 28, 101, 107, 117).
// FLOW: class-validator / local RAG mapper / mock catalog / locale JSON -> deterministic assertions.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { TrainerExerciseListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-dto/trainer-coaching-exercise-management-query.dto';
import { CreateTrainerExerciseDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-dto/trainer-coaching-exercise-management-write.dto';
import enErrors from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-locales/en/trainer-coaching-exercise-management-errors.json';
import enMessages from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-locales/en/trainer-coaching-exercise-management-messages.json';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-locales/hi/trainer-coaching-exercise-management-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-locales/hi/trainer-coaching-exercise-management-messages.json';
import { mapExercisesListToRag } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-mappers/trainer-coaching-exercise-management-rag.mapper';
import {
  MOCK_TRAINER_EXERCISE_LIST,
  TRAINER_EXERCISE_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-tests/fixtures/trainer-coaching-exercise-management-mock-scenarios';

describe('TrainerCoachingExerciseManagement — Contract, Validation, RAG & Locales', () => {
  it('validates create DTO and list query bounds', async () => {
    expect(await validate(plainToInstance(CreateTrainerExerciseDto, { name: 'Bench Press', muscle: 'Chest', difficulty: 'Beginner' }))).toHaveLength(0);
    expect((await validate(plainToInstance(CreateTrainerExerciseDto, { name: 'A', muscle: 'x', difficulty: 'Beginner' }))).map((e) => e.property).sort()).toEqual(['muscle', 'name']);
    expect((await validate(plainToInstance(TrainerExerciseListQueryDto, { page: 0, limit: 101, sortBy: 'evil' }))).map((e) => e.property).sort()).toEqual(['limit', 'page', 'sortBy']);
  });

  it('exposes all 8 canonical ApiResponse mock scenarios', () => {
    const keys = ['ACTIVE', 'EMPTY', 'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'VALIDATION_ERROR', 'SERVER_500', 'TIMEOUT'] as const;
    for (const key of keys) {
      const scenario = TRAINER_EXERCISE_MOCK_SCENARIOS[key];
      expect(typeof scenario.requestId).toBe('string');
      if (scenario.success) expect(scenario.data).not.toBeNull();
      else {
        expect(scenario.data).toBeNull();
        expect(scenario.statusCode).toBeGreaterThanOrEqual(HttpStatus.BAD_REQUEST);
      }
    }
  });

  it('renders RAG markdown for exercise library', () => {
    const md = mapExercisesListToRag(MOCK_TRAINER_EXERCISE_LIST);
    expect(md).toContain('**Barbell Squat** (Intermediate)');
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    expect(Object.keys(hiErrors).sort()).toEqual(Object.keys(enErrors).sort());
    expect(Object.keys(hiMessages).sort()).toEqual(Object.keys(enMessages).sort());
  });
});
