// RESPONSIBILITY: Contract tests verifying event registry, weekday mapping, 8-state mocks, and RAG markdown (Rules 11, 50, 117).
// FLOW: Jest -> pure contract assertions.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_AVAILABILITY_EVENTS } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';
import {
  TrainerAvailabilityInvalidDaysException,
  TrainerAvailabilityInvalidTimeRangeException,
  TrainerAvailabilityStaffMissingException,
  TrainerAvailabilityUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-exceptions/trainer-operations-weekly-availability.exceptions';
import enErrors from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-locales/en/trainer-operations-weekly-availability-errors.json';
import enMessages from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-locales/en/trainer-operations-weekly-availability-messages.json';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-locales/hi/trainer-operations-weekly-availability-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-locales/hi/trainer-operations-weekly-availability-messages.json';
import { mapScheduleToRag } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-mappers/trainer-operations-weekly-availability-rag.mapper';
import {
  AVAIL_ACTIVE_DATA,
  AVAIL_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-tests/fixtures/trainer-operations-weekly-availability-mock-scenarios';

describe('TrainerWeeklyAvailability Contracts', () => {
  it('registers emitted event in EVENT_REGISTRY.TRAINER with valid 3-part name', () => {
    const eventName = TRAINER_AVAILABILITY_EVENTS.UPDATED;
    expect(isValidEventName(eventName)).toBe(true);
    expect(Object.values(EVENT_REGISTRY.TRAINER)).toContain(eventName);
  });

  it('exposes complete canonical 8-state mock catalog and clean RAG markdown', () => {
    expect(Object.keys(AVAIL_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(AVAIL_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    const md = mapScheduleToRag(AVAIL_ACTIVE_DATA);
    expect(md).toContain('**Monday**: 06:00-18:00');
    expect(md).toContain('**Sunday**: Off');
  });

  it('maintains 1:1 EN/HI locale key parity and Devanagari Hindi script', () => {
    const devanagariRegex = /[\u0900-\u097F]/;
    expect(Object.keys(hiErrors).sort()).toEqual(Object.keys(enErrors).sort());
    expect(Object.keys(hiMessages).sort()).toEqual(Object.keys(enMessages).sort());
    for (const value of [...Object.values(hiErrors), ...Object.values(hiMessages)]) {
      expect(value).toMatch(devanagariRegex);
    }
  });

  it('uses canonical ERROR_CATEGORIES on every typed exception', () => {
    expect(new TrainerAvailabilityUnauthenticatedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.UNAUTHORIZED, statusCode: HttpStatus.UNAUTHORIZED });
    expect(new TrainerAvailabilityStaffMissingException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.FORBIDDEN, statusCode: HttpStatus.FORBIDDEN });
    expect(new TrainerAvailabilityInvalidDaysException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.VALIDATION_ERROR, statusCode: HttpStatus.BAD_REQUEST });
    expect(new TrainerAvailabilityInvalidTimeRangeException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.VALIDATION_ERROR, statusCode: HttpStatus.BAD_REQUEST });
  });
});
