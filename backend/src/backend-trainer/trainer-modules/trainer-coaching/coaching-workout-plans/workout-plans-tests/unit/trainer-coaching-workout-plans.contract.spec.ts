// RESPONSIBILITY: Contract tests verifying DTO validation, 8-state mocks, RAG markdown, and domain helpers (Rules 10, 11, 50, 95, 117).
// FLOW: Jest -> pure validation / mappers / event registry / mock catalog assertions.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_WORKOUT_PLAN_EVENTS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-constants/trainer-coaching-workout-plans.constants';
import {
  isValidCalendarDate,
  normalizeWorkoutPlanLevel,
  normalizeWorkoutPlanTags,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-domain/trainer-coaching-workout-plans.domain';
import {
  TrainerWorkoutPlanDuplicateTitleException,
  TrainerWorkoutPlanExercisesRequiredException,
  TrainerWorkoutPlanInactiveException,
  TrainerWorkoutPlanInvalidDateRangeException,
  TrainerWorkoutPlanInvalidLevelException,
  TrainerWorkoutPlanMemberNotAssignedException,
  TrainerWorkoutPlanNotFoundException,
  TrainerWorkoutPlanStaffMissingException,
  TrainerWorkoutPlanUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-exceptions/trainer-coaching-workout-plans.exceptions';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-locales/hi/trainer-coaching-workout-plans-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-locales/hi/trainer-coaching-workout-plans-messages.json';
import {
  mapAssignedMembersToRag,
  mapWorkoutPlansListToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-mappers/trainer-coaching-workout-plans-rag.mapper';
import {
  WORKOUT_PLANS_ACTIVE_DATA,
  WORKOUT_PLANS_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-tests/fixtures/trainer-coaching-workout-plans-mock-scenarios';

describe('TrainerWorkoutPlan Contracts', () => {
  it('registers all 4 emitted events in EVENT_REGISTRY.TRAINER with valid 3-part names', () => {
    const events = Object.values(TRAINER_WORKOUT_PLAN_EVENTS);
    const registryValues: string[] = Object.values(EVENT_REGISTRY.TRAINER);
    expect(events).toHaveLength(4);
    for (const eventName of events) {
      expect(isValidEventName(eventName)).toBe(true);
      expect(registryValues).toContain(eventName);
    }
  });

  it('normalizes level labels, deduplicates tags, and validates real calendar dates', () => {
    expect(normalizeWorkoutPlanLevel('All Levels')).toEqual({ db: 'BEGINNER', wire: 'All Levels' });
    expect(normalizeWorkoutPlanLevel('intermediate')).toEqual({ db: 'INTERMEDIATE', wire: 'Intermediate' });
    expect(() => normalizeWorkoutPlanLevel('Expert')).toThrow(TrainerWorkoutPlanInvalidLevelException);
    expect(normalizeWorkoutPlanTags('Strength, Full Body, strength, ')).toEqual(['Strength', 'Full Body']);
    expect(isValidCalendarDate('2026-02-28')).toBe(true);
    expect(isValidCalendarDate('2026-02-30')).toBe(false);
  });

  it('exposes complete canonical 8-state mock catalog with HttpStatus enums', () => {
    expect(Object.keys(WORKOUT_PLANS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(WORKOUT_PLANS_MOCK_SCENARIOS.FORBIDDEN.statusCode).toBe(HttpStatus.FORBIDDEN);
    expect(WORKOUT_PLANS_MOCK_SCENARIOS.NOT_FOUND.body.data).toBeNull();
    expect(WORKOUT_PLANS_MOCK_SCENARIOS.TIMEOUT.statusCode).toBe(HttpStatus.GATEWAY_TIMEOUT);
  });

  it('renders clean Markdown RAG output for workout plans and assigned members', () => {
    const plansMd = mapWorkoutPlansListToRag(WORKOUT_PLANS_ACTIVE_DATA);
    expect(plansMd).toContain('**Full Body Fundamentals** (Beginner)');
    expect(plansMd).toContain('Focus: Strength');

    const membersMd = mapAssignedMembersToRag([{ id: 'm-1', name: 'Aarav Sharma' }]);
    expect(membersMd).toContain('- Aarav Sharma');
    expect(membersMd).not.toContain('m-1');
  });

  it('includes canonical ERROR_CATEGORIES on every typed exception (Rule 64)', () => {
    const cases = [
      [new TrainerWorkoutPlanUnauthenticatedException(), HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED],
      [new TrainerWorkoutPlanStaffMissingException(), HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN],
      [new TrainerWorkoutPlanNotFoundException(), HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND],
      [new TrainerWorkoutPlanDuplicateTitleException(), HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT],
      [new TrainerWorkoutPlanInactiveException(), HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT],
      [new TrainerWorkoutPlanInvalidLevelException(), HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR],
      [new TrainerWorkoutPlanInvalidDateRangeException(), HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR],
      [new TrainerWorkoutPlanExercisesRequiredException(), HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR],
      [new TrainerWorkoutPlanMemberNotAssignedException(), HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN],
    ] as const;

    for (const [ex, status, category] of cases) {
      expect(ex.getStatus()).toBe(status);
      expect(ex.getResponse()).toMatchObject({ statusCode: status, error: category });
    }
  });

  it('stores Devanagari Hindi locale strings for all error and message keys (Rule 107)', () => {
    const devanagari = /[\u0900-\u097F]/;
    for (const value of [...Object.values(hiErrors), ...Object.values(hiMessages)]) {
      expect(value).toMatch(devanagari);
    }
  });
});
