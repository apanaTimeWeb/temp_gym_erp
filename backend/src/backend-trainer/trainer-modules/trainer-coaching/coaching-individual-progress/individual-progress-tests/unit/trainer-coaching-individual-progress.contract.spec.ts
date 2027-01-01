// RESPONSIBILITY: Contract tests verifying event registry, unit conversions, BMI math, 8-state mocks, and redacted RAG markdown (Rules 10, 11, 50, 53, 117).
// FLOW: Jest -> pure contract assertions.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_PROGRESS_EVENTS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';
import {
  assertValidProgressDate,
  bpsToPercent,
  calculateBmi,
  gramsToKg,
  kgToGrams,
  percentToBps,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-domain/trainer-coaching-individual-progress.domain';
import { ProgressEntriesQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-dto/trainer-coaching-individual-progress-query.dto';
import {
  TrainerProgressEntryNotFoundException,
  TrainerProgressInvalidDateException,
  TrainerProgressMemberNotAssignedException,
  TrainerProgressUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-exceptions/trainer-coaching-individual-progress.exceptions';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-locales/hi/trainer-coaching-individual-progress-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-locales/hi/trainer-coaching-individual-progress-messages.json';
import {
  mapProgressEntriesToRag,
  mapProgressSummaryToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-mappers/trainer-coaching-individual-progress-rag.mapper';
import {
  PROGRESS_ACTIVE_DATA,
  PROGRESS_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-tests/fixtures/trainer-coaching-individual-progress-mock-scenarios';

describe('TrainerIndividualProgress Contracts', () => {
  it('registers all 3 emitted events in EVENT_REGISTRY.TRAINER with valid 3-part names', () => {
    const events = Object.values(TRAINER_PROGRESS_EVENTS);
    const registryValues: string[] = Object.values(EVENT_REGISTRY.TRAINER);
    expect(events).toHaveLength(3);
    for (const eventName of events) {
      expect(isValidEventName(eventName)).toBe(true);
      expect(registryValues).toContain(eventName);
    }
  });

  it('performs exact single-conversion unit math and validates calendar dates', () => {
    expect(kgToGrams(75.5)).toBe(75500);
    expect(gramsToKg(75500)).toBe(75.5);
    expect(percentToBps(18.2)).toBe(1820);
    expect(bpsToPercent(1820)).toBe(18.2);
    expect(calculateBmi(75.5, 175)).toBe(24.65);
    expect(() => assertValidProgressDate('2026-02-30')).toThrow(TrainerProgressInvalidDateException);
  });

  it('exposes complete canonical 8-state mock catalog with HttpStatus enums', () => {
    expect(Object.keys(PROGRESS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(PROGRESS_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(PROGRESS_MOCK_SCENARIOS.NOT_FOUND.body.data).toBeNull();
  });

  it('omits medical notes and internal IDs from RAG markdown', () => {
    const entriesMd = mapProgressEntriesToRag({
      ...PROGRESS_ACTIVE_DATA,
      entries: [{ ...PROGRESS_ACTIVE_DATA.entries[0]!, notes: 'SECRET_MEDICAL_NOTE' }],
    });
    expect(entriesMd).toContain('75.5 kg');
    expect(entriesMd).not.toContain('SECRET_MEDICAL_NOTE');

    const sumMd = mapProgressSummaryToRag({
      memberId: 'm-1',
      memberName: 'Aarav',
      totalEntries: 1,
      latestEntry: { ...PROGRESS_ACTIVE_DATA.entries[0]!, notes: 'SECRET_MEDICAL_NOTE' },
      firstEntry: PROGRESS_ACTIVE_DATA.entries[0]!,
      weightChangeKg: 0,
      bmiChange: 0,
    });
    expect(sumMd).toContain('Aarav');
    expect(sumMd).not.toContain('SECRET_MEDICAL_NOTE');
    expect(sumMd).not.toContain('m-1');
  });

  it('extends canonical PaginationQueryDto with default limit 10 (Rule 94)', () => {
    const dto = new ProgressEntriesQueryDto();
    expect(dto).toBeInstanceOf(PaginationQueryDto);
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
    expect(dto.format).toBe('json');
  });

  it('populates ERROR_CATEGORIES on typed exceptions (Rule 64)', () => {
    expect(new TrainerProgressUnauthenticatedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.UNAUTHORIZED });
    expect(new TrainerProgressMemberNotAssignedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.FORBIDDEN });
    expect(new TrainerProgressEntryNotFoundException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.NOT_FOUND });
    expect(new TrainerProgressInvalidDateException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.VALIDATION_ERROR });
  });

  it('uses Devanagari Hindi script in all co-located HI error and message locales (Rule 107)', () => {
    const devanagari = /[\u0900-\u097F]/;
    for (const value of [...Object.values(hiErrors), ...Object.values(hiMessages)]) {
      expect(devanagari.test(value)).toBe(true);
    }
  });
});
