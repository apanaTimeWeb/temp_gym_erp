// RESPONSIBILITY: Contract tests verifying event registry, meal sanitization, 8-state mocks, and RAG markdown (Rules 10, 11, 50, 117).
// FLOW: Jest -> pure contract assertions.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_DIET_EVENTS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';
import { normalizeDietMeals } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-domain/trainer-coaching-diet-library-and-assignments.domain';
import { TrainerDietListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-dto/trainer-coaching-diet-library-and-assignments-query.dto';
import {
  TrainerDietAlreadyDeletionRequestedException,
  TrainerDietNotFoundException,
  TrainerDietStaffMissingException,
  TrainerDietUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-exceptions/trainer-coaching-diet-library-and-assignments.exceptions';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-locales/hi/trainer-coaching-diet-library-and-assignments-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-locales/hi/trainer-coaching-diet-library-and-assignments-messages.json';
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

  it('extends canonical PaginationQueryDto with default limit 10 (Rule 94)', () => {
    const dto = new TrainerDietListQueryDto();
    expect(dto).toBeInstanceOf(PaginationQueryDto);
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
    expect(dto.format).toBe('json');
  });

  it('populates ERROR_CATEGORIES on typed exceptions (Rule 64)', () => {
    expect(new TrainerDietUnauthenticatedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.UNAUTHORIZED });
    expect(new TrainerDietStaffMissingException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.FORBIDDEN });
    expect(new TrainerDietNotFoundException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.NOT_FOUND });
    expect(new TrainerDietAlreadyDeletionRequestedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.CONFLICT });
  });

  it('uses Devanagari Hindi script in all co-located HI error and message locales (Rule 107)', () => {
    const devanagari = /[\u0900-\u097F]/;
    for (const value of [...Object.values(hiErrors), ...Object.values(hiMessages)]) {
      expect(devanagari.test(value)).toBe(true);
    }
  });
});
