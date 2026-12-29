// RESPONSIBILITY: Contract tests verifying EVENT_REGISTRY, 8-state mocks, timezone bounds, and PII-free RAG markdown (Rules 11, 50, 71, 117).
// FLOW: Jest -> pure contract & domain assertions.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_ATTENDANCE_EVENTS } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';
import {
  maskPhoneNumber,
  resolveAttendanceDateBounds,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-domain/trainer-operations-trainer-attendance.domain';
import {
  TrainerAttendanceAlreadyCheckedInException,
  TrainerAttendanceAlreadyCheckedOutException,
  TrainerAttendanceForbiddenScopeException,
  TrainerAttendanceInvalidPayloadException,
  TrainerAttendanceInvalidTimeRangeException,
  TrainerAttendanceMemberNotAssignedException,
  TrainerAttendanceMemberNotFoundException,
  TrainerAttendanceOpenRecordMissingException,
  TrainerAttendanceStaffMissingException,
  TrainerAttendanceUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-exceptions/trainer-operations-trainer-attendance.exceptions';
import enErrors from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-locales/en/trainer-operations-trainer-attendance-errors.json';
import enMessages from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-locales/en/trainer-operations-trainer-attendance-messages.json';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-locales/hi/trainer-operations-trainer-attendance-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-locales/hi/trainer-operations-trainer-attendance-messages.json';
import {
  mapAttendanceListToRag,
  mapAttendanceStatsToRag,
  mapMembersBasicToRag,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-mappers/trainer-operations-trainer-attendance-rag.mapper';
import { escapeLikePattern } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-repositories/trainer-operations-trainer-attendance-read.repository';
import {
  ATTEND_ACTIVE_DATA,
  ATTEND_ACTIVE_STATS,
  ATTEND_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-tests/fixtures/trainer-operations-trainer-attendance-mock-scenarios';

describe('TrainerAttendance Contracts', () => {
  it('registers all 3 emitted events in EVENT_REGISTRY.TRAINER with valid 3-part names', () => {
    for (const eventName of Object.values(TRAINER_ATTENDANCE_EVENTS)) {
      expect(isValidEventName(eventName)).toBe(true);
      expect(Object.values(EVENT_REGISTRY.TRAINER)).toContain(eventName);
    }
  });

  it('exposes complete canonical 8-state mock catalog and clean PII-free RAG markdown', () => {
    expect(Object.keys(ATTEND_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(ATTEND_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    const listMd = mapAttendanceListToRag(ATTEND_ACTIVE_DATA);
    expect(listMd).toContain('Aarav Trainer');
    expect(listMd).not.toContain('9876543210');
    expect(mapAttendanceStatsToRag(ATTEND_ACTIVE_STATS)).toContain('Total Check-Ins: 2');
    const membersMd = mapMembersBasicToRag([{ id: 'm1', name: 'Rahul Sharma', phone: '******3210' }]);
    expect(membersMd).toContain('Rahul Sharma');
    expect(membersMd).not.toContain('3210');
  });

  it('computes tenant-TZ civil date windows and masks phones safely', () => {
    const bounds = resolveAttendanceDateBounds('LAST_7_DAYS', new Date('2026-12-28T20:00:00.000Z'), 'Asia/Kolkata');
    expect(bounds.today).toBe('2026-12-29');
    expect(bounds.startDate).toBe('2026-12-23');
    expect(maskPhoneNumber('9876543210')).toBe('******3210');
    expect(maskPhoneNumber('1234')).toBe('****');
  });

  it('maintains 1:1 EN/HI locale key parity and Devanagari Hindi script', () => {
    const devanagariRegex = /[\u0900-\u097F]/;
    expect(Object.keys(hiErrors).sort()).toEqual(Object.keys(enErrors).sort());
    expect(Object.keys(hiMessages).sort()).toEqual(Object.keys(enMessages).sort());
    for (const value of [...Object.values(hiErrors), ...Object.values(hiMessages)]) {
      expect(value).toMatch(devanagariRegex);
    }
  });

  it('uses canonical ERROR_CATEGORIES on every typed exception and escapes LIKE wildcards', () => {
    expect(new TrainerAttendanceUnauthenticatedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.UNAUTHORIZED, statusCode: HttpStatus.UNAUTHORIZED });
    expect(new TrainerAttendanceStaffMissingException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.NOT_FOUND, statusCode: HttpStatus.NOT_FOUND });
    expect(new TrainerAttendanceForbiddenScopeException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.FORBIDDEN, statusCode: HttpStatus.FORBIDDEN });
    expect(new TrainerAttendanceMemberNotFoundException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.NOT_FOUND, statusCode: HttpStatus.NOT_FOUND });
    expect(new TrainerAttendanceMemberNotAssignedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.FORBIDDEN, statusCode: HttpStatus.FORBIDDEN });
    expect(new TrainerAttendanceInvalidPayloadException('Bad payload').getResponse()).toMatchObject({ error: ERROR_CATEGORIES.VALIDATION_ERROR, statusCode: HttpStatus.BAD_REQUEST });
    expect(new TrainerAttendanceInvalidTimeRangeException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.VALIDATION_ERROR, statusCode: HttpStatus.BAD_REQUEST });
    expect(new TrainerAttendanceAlreadyCheckedInException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.CONFLICT, statusCode: HttpStatus.CONFLICT });
    expect(new TrainerAttendanceOpenRecordMissingException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.NOT_FOUND, statusCode: HttpStatus.NOT_FOUND });
    expect(new TrainerAttendanceAlreadyCheckedOutException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.CONFLICT, statusCode: HttpStatus.CONFLICT });
    expect(escapeLikePattern('100%_a\\b')).toBe('100\\%\\_a\\\\b');
  });
});
