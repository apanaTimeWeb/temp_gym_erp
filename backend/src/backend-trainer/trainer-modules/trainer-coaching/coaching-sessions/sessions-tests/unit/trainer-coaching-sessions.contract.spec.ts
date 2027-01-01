// RESPONSIBILITY: Contract tests verifying event registry, datetime parsing, 8-state mocks, and phone-masked RAG markdown (Rules 10, 11, 50, 117).
// FLOW: Jest -> pure contract assertions.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_SESSION_EVENTS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';
import {
  buildScheduledAtUtc,
  parseDurationMinutes,
  toWireSessionStatus,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-domain/trainer-coaching-sessions.domain';
import {
  TrainerBookingRequestNotFoundException,
  TrainerSessionInvalidDatetimeException,
  TrainerSessionInvalidStateException,
  TrainerSessionMemberNotAssignedException,
  TrainerSessionMemberRequiredException,
  TrainerSessionNotFoundException,
  TrainerSessionSlotConflictException,
  TrainerSessionStaffMissingException,
  TrainerSessionUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-exceptions/trainer-coaching-sessions.exceptions';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-locales/hi/trainer-coaching-sessions-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-locales/hi/trainer-coaching-sessions-messages.json';
import {
  mapSessionMembersToRag,
  mapSessionsListToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-mappers/trainer-coaching-sessions-rag.mapper';
import {
  SESSION_ACTIVE_DATA,
  SESSION_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-tests/fixtures/trainer-coaching-sessions-mock-scenarios';

describe('TrainerCoachingSessions Contracts', () => {
  it('registers all 5 emitted events in EVENT_REGISTRY.TRAINER with valid 3-part names', () => {
    const events = Object.values(TRAINER_SESSION_EVENTS);
    const registryValues: string[] = Object.values(EVENT_REGISTRY.TRAINER);
    expect(events).toHaveLength(5);
    for (const eventName of events) {
      expect(isValidEventName(eventName)).toBe(true);
      expect(registryValues).toContain(eventName);
    }
  });

  it('parses 12h/24h times, durations, and DB status labels accurately', () => {
    expect(buildScheduledAtUtc('2026-12-28', '06:30 PM').toISOString()).toBe('2026-12-28T13:00:00.000Z');
    expect(buildScheduledAtUtc('2026-12-28', '00:30').toISOString()).toBe('2026-12-27T19:00:00.000Z');
    expect(() => buildScheduledAtUtc('2026-02-30', '09:00')).toThrow(TrainerSessionInvalidDatetimeException);
    expect(parseDurationMinutes('45 min')).toBe(45);
    expect(toWireSessionStatus('MISSED')).toBe('No Show');
    expect(toWireSessionStatus('COMPLETED')).toBe('Completed');
    expect(toWireSessionStatus('SCHEDULED')).toBe('Upcoming');
  });

  it('exposes complete canonical 8-state mock catalog with HttpStatus enums', () => {
    expect(Object.keys(SESSION_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(SESSION_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(SESSION_MOCK_SCENARIOS.NOT_FOUND.body.data).toBeNull();
  });

  it('masks member phones in RAG markdown and omits internal IDs', () => {
    const listMd = mapSessionsListToRag(SESSION_ACTIVE_DATA);
    expect(listMd).toContain('**PT - Rahul Sharma** (Upcoming)');
    const membersMd = mapSessionMembersToRag([{ id: 'm-1', name: 'Rahul Sharma', phone: '9876543210', remainingSessions: 4 }]);
    expect(membersMd).toContain('Rahul Sharma');
    expect(membersMd).not.toContain('9876543210');
    expect(membersMd).not.toContain('m-1');
  });

  it('includes canonical ERROR_CATEGORIES on every typed exception (Rule 64)', () => {
    const cases = [
      [new TrainerSessionUnauthenticatedException(), HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED],
      [new TrainerSessionStaffMissingException(), HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN],
      [new TrainerSessionNotFoundException(), HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND],
      [new TrainerBookingRequestNotFoundException(), HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND],
      [new TrainerSessionSlotConflictException(), HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT],
      [new TrainerSessionInvalidStateException(), HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT],
      [new TrainerSessionInvalidDatetimeException(), HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR],
      [new TrainerSessionMemberRequiredException(), HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR],
      [new TrainerSessionMemberNotAssignedException(), HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN],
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
