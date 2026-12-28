// RESPONSIBILITY: Contract tests verifying EVENT_REGISTRY, anti-100x minor-unit math, 8-state mocks, and RAG markdown (Rules 11, 50, 109, 117).
// FLOW: Jest -> pure contract & domain assertions.

import { HttpStatus } from '@nestjs/common';

import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_EARNINGS_EVENTS } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';
import {
  getPeriodEndDate,
  sanitizeAdvanceReason,
  toSafeMinorInt,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-domain/trainer-earnings-overview-and-ledger.domain';
import { mapEarningsDataToRag } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-mappers/trainer-earnings-overview-and-ledger-rag.mapper';
import {
  EARNINGS_ACTIVE_DATA,
  EARNINGS_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-tests/fixtures/trainer-earnings-overview-and-ledger-mock-scenarios';

describe('TrainerEarnings Contracts', () => {
  it('registers emitted event in EVENT_REGISTRY.TRAINER with valid 3-part name', () => {
    const eventName = TRAINER_EARNINGS_EVENTS.ADVANCE_REQUESTED;
    expect(isValidEventName(eventName)).toBe(true);
    expect(Object.values(EVENT_REGISTRY.TRAINER)).toContain(eventName);
  });

  it('formats RAG markdown once from minor units (anti-100x) and verifies 8-state catalog', () => {
    expect(toSafeMinorInt('300000')).toBe(300_000);
    expect(toSafeMinorInt('-5')).toBe(0);
    expect(getPeriodEndDate('2026-02')).toBe('2026-02-28');
    expect(sanitizeAdvanceReason('<i>Urgent</i>\nneed')).toBe('Urgent need');
    const md = mapEarningsDataToRag(EARNINGS_ACTIVE_DATA);
    expect(md).toContain('INR 45000.00');
    expect(md).toContain('INR 15000.00');
    expect(Object.keys(EARNINGS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(EARNINGS_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
  });
});
