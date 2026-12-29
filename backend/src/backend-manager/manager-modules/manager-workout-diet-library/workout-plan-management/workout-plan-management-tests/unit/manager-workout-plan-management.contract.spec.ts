// RESPONSIBILITY: Contract tests for workout-plan-management validation, RAG output & 8-state scenarios (Rules 10, 107, 117).
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

import { MANAGER_WORKOUT_PLAN_MANAGEMENT_EVENTS } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-constants/manager-workout-plan-management-events.constants';
import {
  escapeWorkoutPlanLikePattern,
  isValidWorkoutDaysValue,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-domain/manager-workout-plan-management.domain';
import {
  CreateWorkoutPlanDto,
  ManagerWorkoutPlanListQueryDto,
  UpdateWorkoutPlanDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-dto/manager-workout-plan-management.dto';
import {
  mapWorkoutPlanDetailToRag,
  mapWorkoutPlansListToRag,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-mappers/manager-workout-plan-management-rag.mapper';
import { toWorkoutWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-mappers/manager-workout-plan-management.mapper';
import { WORKOUT_PLAN_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-tests/fixtures/manager-workout-plan-management-mock-scenarios';
import { buildSeededWorkoutPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-tests/harness/workout-plan-management.seed';

describe('ManagerWorkoutPlanManagement Contracts', () => {
  it('registers all emitted events in global EVENT_REGISTRY and covers 8 mock scenarios', () => {
    const allEvents = new Set<string>(Object.values(EVENT_REGISTRY.MANAGER));
    for (const evt of Object.values(MANAGER_WORKOUT_PLAN_MANAGEMENT_EVENTS)) {
      expect(allEvents.has(evt)).toBe(true);
    }
    expect(Object.keys(WORKOUT_PLAN_MOCK_SCENARIOS)).toHaveLength(8);
  });

  it('accepts FE empty/ALL level filter, defaults limit=10, and rejects invalid level', async () => {
    const emptyFilter = plainToInstance(ManagerWorkoutPlanListQueryDto, { search: '', level: '', page: '1' });
    expect(emptyFilter.level).toBeUndefined();
    expect(emptyFilter.limit).toBe(10);
    expect(await validate(emptyFilter)).toHaveLength(0);

    const allFilter = plainToInstance(ManagerWorkoutPlanListQueryDto, { level: 'ALL' });
    expect(allFilter.level).toBeUndefined();
    expect(await validate(allFilter)).toHaveLength(0);

    const lowerFilter = plainToInstance(ManagerWorkoutPlanListQueryDto, { level: 'intermediate' });
    expect(lowerFilter.level).toBe('INTERMEDIATE');
    expect(await validate(lowerFilter)).toHaveLength(0);

    const badFilter = plainToInstance(ManagerWorkoutPlanListQueryDto, { level: 'EXPERT' });
    expect((await validate(badFilter)).length).toBeGreaterThanOrEqual(1);
  });

  it('validates scalar/structured days, trimmed tags, partial updates & invalid bounds', async () => {
    expect(isValidWorkoutDaysValue(0)).toBe(false);
    expect(isValidWorkoutDaysValue(366)).toBe(false);
    expect(isValidWorkoutDaysValue(4)).toBe(true);
    expect(isValidWorkoutDaysValue([{ day: 1, focus: 'Push', isRest: false, exercises: [{ name: 'Bench', sets: 3, reps: 10 }] }])).toBe(true);
    expect(isValidWorkoutDaysValue([{ day: 1, focus: 'Push', isRest: false, exercises: [{ name: 'Bench', sets: 0, reps: 10 }] }])).toBe(false);
    expect(isValidWorkoutDaysValue([{ day: 1, focus: 'Push', isRest: 'yes' }])).toBe(false);

    const invalidDto = plainToInstance(CreateWorkoutPlanDto, { name: 'X', level: 'INVALID', days: 0, exercises: 0, focus: 'a', duration: 'b', tags: ['   '] });
    const errors = await validate(invalidDto);
    expect(errors.length).toBeGreaterThanOrEqual(5);

    const validPartial = plainToInstance(UpdateWorkoutPlanDto, { isActive: false });
    expect(await validate(validPartial)).toHaveLength(0);

    const invalidPartial = plainToInstance(UpdateWorkoutPlanDto, { days: 0 });
    expect((await validate(invalidPartial)).length).toBeGreaterThanOrEqual(1);
  });

  it('maps wire DTO without internal tenant IDs, escapes ILIKE wildcards, and renders RAG markdown', () => {
    expect(escapeWorkoutPlanLikePattern('100%_a\\b')).toBe('100\\%\\_a\\\\b');
    const wire = toWorkoutWire(buildSeededWorkoutPlanEntity());
    expect(wire).not.toHaveProperty('gymId');
    expect(wire).not.toHaveProperty('branchId');
    expect(mapWorkoutPlansListToRag({ workouts: [wire], total: 1 })).toContain('Upper/Lower Split');
    expect(mapWorkoutPlanDetailToRag(wire)).toContain('**Level:** INTERMEDIATE');
  });
});
