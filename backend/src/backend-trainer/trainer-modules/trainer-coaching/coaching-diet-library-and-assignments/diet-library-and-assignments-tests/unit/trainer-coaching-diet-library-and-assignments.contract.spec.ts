// RESPONSIBILITY: Contract tests verifying event registry, meal sanitization, 8-state mocks, and RAG markdown (Rules 10, 11, 50, 117).
// FLOW: Jest -> pure contract assertions.

import { HttpStatus } from '@nestjs/common';

import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_DIET_EVENTS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';
import { normalizeDietMeals } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-domain/trainer-coaching-diet-library-and-assignments.domain';
import {
  mapDietAssignedMembersToRag,
  mapDietPlansListToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-mappers/trainer-coaching-diet-library-and-assignments-rag.mapper';
import {
  DIET_ACTIVE_DATA,
  DIET_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-tests/fixtures/trainer-coaching-diet-library-and-assignments-mock-scenarios';

describe('TrainerDietLibrary Contracts', () => {
  it('registers all 4 emitted events in EVENT_REGISTRY.TRAINER with valid 3-part names', () => {
    const events = Object.values(TRAINER_DIET_EVENTS);
    const registryValues: string[] = Object.values(EVENT_REGISTRY.TRAINER);
    expect(events).toHaveLength(4);
    for (const eventName of events) {
      expect(isValidEventName(eventName)).toBe(true);
      expect(registryValues).toContain(eventName);
    }
  });

  it('sanitizes mixed string/object meal entries safely', () => {
    const meals = normalizeDietMeals([
      '<b>Protein</b> oats',
      '   ',
      { name: 'Lunch', calories: 550, foods: ['Rice', 'Dal', ''] },
      {},
      42,
    ]);
    expect(meals).toHaveLength(2);
    expect(meals[0]).toBe('Protein oats');
    expect(meals[1]).toEqual({ name: 'Lunch', calories: 550, foods: ['Rice', 'Dal'] });
  });

  it('exposes complete canonical 8-state mock catalog with HttpStatus enums', () => {
    expect(Object.keys(DIET_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(DIET_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(DIET_MOCK_SCENARIOS.NOT_FOUND.body.data).toBeNull();
  });

  it('renders clean Markdown RAG output without internal IDs or PII', () => {
    const plansMd = mapDietPlansListToRag(DIET_ACTIVE_DATA);
    expect(plansMd).toContain('**Lean Protein Plan** (Weight Loss)');
    expect(plansMd).toContain('1800 kcal');

    const membersMd = mapDietAssignedMembersToRag([{ id: 'm-1', name: 'Aarav', assignedDietPlanId: 'd-1' }]);
    expect(membersMd).toContain('- Aarav (Diet Assigned)');
    expect(membersMd).not.toContain('m-1');
  });
});
