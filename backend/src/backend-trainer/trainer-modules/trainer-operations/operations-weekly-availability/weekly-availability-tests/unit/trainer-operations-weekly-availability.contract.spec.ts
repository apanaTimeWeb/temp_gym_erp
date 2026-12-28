// RESPONSIBILITY: Contract tests verifying event registry, weekday mapping, 8-state mocks, and RAG markdown (Rules 11, 50, 117).
// FLOW: Jest -> pure contract assertions.

import { HttpStatus } from '@nestjs/common';

import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_AVAILABILITY_EVENTS } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';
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
});
