// RESPONSIBILITY: Contract tests verifying EVENT_REGISTRY, date math, XSS sanitize, 8-state mocks, and PII-free RAG markdown (Rules 11, 46, 50, 71, 117).
// FLOW: Jest -> pure contract & domain assertions.

import { HttpStatus } from '@nestjs/common';

import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_LEAVE_EVENTS } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';
import {
  sanitizeLeaveReason,
  validateAndComputeLeaveRange,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-domain/trainer-operations-leave-requests.domain';
import { mapLeaveRequestsToRag } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-mappers/trainer-operations-leave-requests-rag.mapper';
import {
  LEAVES_ACTIVE_DATA,
  LEAVES_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-tests/fixtures/trainer-operations-leave-requests-mock-scenarios';

describe('TrainerLeaveRequests Contracts', () => {
  it('registers both emitted events in EVENT_REGISTRY.TRAINER with valid 3-part names', () => {
    for (const eventName of Object.values(TRAINER_LEAVE_EVENTS)) {
      expect(isValidEventName(eventName)).toBe(true);
      expect(Object.values(EVENT_REGISTRY.TRAINER)).toContain(eventName);
    }
  });

  it('validates inclusive calendar days, sanitizes reason HTML, and hides free-text reason from RAG', () => {
    expect(validateAndComputeLeaveRange('2026-12-30', '2026-12-31')).toEqual({ startDate: '2026-12-30', endDate: '2026-12-31', totalDays: 2 });
    expect(sanitizeLeaveReason('<script>x</script> Sick   leave\tday')).toBe('x Sick leave day');
    const md = mapLeaveRequestsToRag(LEAVES_ACTIVE_DATA);
    expect(md).toContain('2026-12-30');
    expect(md).not.toContain('Family function');
    expect(Object.keys(LEAVES_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(LEAVES_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
  });
});
