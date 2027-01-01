// RESPONSIBILITY: Contract tests for library-diet-plans DTO validation, null-omission wire mapping, RAG output & 8-state scenarios.
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

import { MANAGER_LIBRARY_DIET_PLANS_EVENTS } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-constants/manager-library-diet-plans-events.constants';
import {
  escapeDietLikePattern,
  isValidMealsValue,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-domain/manager-library-diet-plans.domain';
import {
  CreateDietPlanDto,
  ManagerDietPlanListQueryDto,
  UpdateDietPlanDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-dto/manager-library-diet-plans.dto';
import {
  mapDietPlanDetailToRag,
  mapDietPlansListToRag,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-mappers/manager-library-diet-plans-rag.mapper';
import { toDietPlanWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-mappers/manager-library-diet-plans.mapper';
import { DIET_PLAN_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-tests/fixtures/manager-library-diet-plans-mock-scenarios';
import { buildSeededDietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-tests/harness/library-diet-plans.seed';

describe('ManagerLibraryDietPlans Contracts', () => {
  it('registers all emitted events in global EVENT_REGISTRY and covers 8 mock scenarios', () => {
    const allEvents = new Set<string>(Object.values(EVENT_REGISTRY.MANAGER));
    for (const evt of Object.values(MANAGER_LIBRARY_DIET_PLANS_EVENTS)) {
      expect(allEvents.has(evt)).toBe(true);
    }
    expect(Object.keys(DIET_PLAN_MOCK_SCENARIOS)).toHaveLength(8);
  });

  it('defaults limit=10, normalizes empty/ALL goal & parses deletionRequested filter', async () => {
    const q = plainToInstance(ManagerDietPlanListQueryDto, { search: '  lean ', goal: 'ALL', deletionRequested: 'true' });
    expect(q.limit).toBe(10);
    expect(q.search).toBe('lean');
    expect(q.goal).toBeUndefined();
    expect(q.deletionRequested).toBe(true);
    expect(await validate(q)).toHaveLength(0);

    const emptyGoal = plainToInstance(ManagerDietPlanListQueryDto, { goal: '' });
    expect(emptyGoal.goal).toBeUndefined();
    expect(await validate(emptyGoal)).toHaveLength(0);
  });

  it('validates meals, calories >= 1, macros >= 0, null clearing & rejects invalid payloads', async () => {
    expect(isValidMealsValue(['Breakfast', { time: '1 PM', name: 'Lunch', calories: 0, foods: ['Rice'] }])).toBe(true);
    expect(isValidMealsValue(['   '])).toBe(false);
    expect(isValidMealsValue([{ unknownField: true }])).toBe(false);
    expect(isValidMealsValue([{ calories: -10 }])).toBe(false);
    expect(escapeDietLikePattern('100%_lean\\a')).toBe('100\\%\\_lean\\\\a');

    const bad = plainToInstance(CreateDietPlanDto, { name: 'X', goal: '', calories: 0, protein: -1, meals: [''] });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(4);

    const zeroMacros = plainToInstance(CreateDietPlanDto, { name: 'Keto Plan', goal: 'Weight Loss', calories: 1500, protein: 120, carbs: 0, fats: 100 });
    expect(await validate(zeroMacros)).toHaveLength(0);

    const clearNull = plainToInstance(UpdateDietPlanDto, { calories: null, description: null, deletionRequested: false });
    expect(await validate(clearNull)).toHaveLength(0);
    expect(clearNull.calories).toBeNull();
  });

  it('omits null optional keys for FE Zod parity, strips internal tenant IDs & renders RAG markdown', () => {
    const wire = toDietPlanWire(
      buildSeededDietPlanEntity({ caloriesTarget: null, proteinG: 0, carbsG: null, fatsG: null, description: null, deletionReason: null, createdByName: null }),
    );
    expect(wire).not.toHaveProperty('gymId');
    expect(wire).not.toHaveProperty('branchId');
    expect(wire).not.toHaveProperty('calories');
    expect(wire).not.toHaveProperty('description');
    expect(wire).not.toHaveProperty('deletionReason');
    expect(wire).not.toHaveProperty('createdBy');
    expect(wire.protein).toBe(0);
    expect(mapDietPlansListToRag({ dietPlans: [wire], total: 1 })).toContain('Lean Weight Loss');
    expect(mapDietPlanDetailToRag(wire)).toContain('**Goal:** Weight Loss');
  });
});
