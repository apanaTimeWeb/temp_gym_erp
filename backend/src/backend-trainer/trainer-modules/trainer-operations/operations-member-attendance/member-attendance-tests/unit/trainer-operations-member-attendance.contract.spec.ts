// RESPONSIBILITY: Contract tests verifying EVENT_REGISTRY, sessionType enum mapping, 8-state mocks, TZ bounds, and PII-free RAG markdown (Rules 11, 50, 71, 95, 117).
// FLOW: Jest -> pure contract & domain assertions.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { MEMBER_ATTENDANCE_EVENTS } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';
import {
  maskMemberPhone,
  resolveMemberAttendanceDateBounds,
  toDbSessionType,
  toWireSessionType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-domain/trainer-operations-member-attendance.domain';
import {
  MemberAttendanceAlreadyCheckedOutException,
  MemberAttendanceAlreadyRecordedException,
  MemberAttendanceForbiddenRecordException,
  MemberAttendanceInvalidPayloadException,
  MemberAttendanceInvalidTimeRangeException,
  MemberAttendanceMemberNotAssignedException,
  MemberAttendanceMemberNotFoundException,
  MemberAttendanceRecordNotFoundException,
  MemberAttendanceStaffMissingException,
  MemberAttendanceUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-exceptions/trainer-operations-member-attendance.exceptions';
import enErrors from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-locales/en/trainer-operations-member-attendance-errors.json';
import enMessages from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-locales/en/trainer-operations-member-attendance-messages.json';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-locales/hi/trainer-operations-member-attendance-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-locales/hi/trainer-operations-member-attendance-messages.json';
import {
  mapMemberAttendanceBasicsToRag,
  mapMemberAttendanceListToRag,
  mapMemberAttendanceStatsToRag,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-mappers/trainer-operations-member-attendance-rag.mapper';
import { escapeLikePattern } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-repositories/trainer-operations-member-attendance-read.repository';
import {
  MEMBER_ATTEND_ACTIVE_DATA,
  MEMBER_ATTEND_ACTIVE_STATS,
  MEMBER_ATTEND_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-tests/fixtures/trainer-operations-member-attendance-mock-scenarios';

describe('MemberAttendance Contracts', () => {
  it('registers both emitted events in EVENT_REGISTRY.TRAINER with valid 3-part names', () => {
    for (const eventName of Object.values(MEMBER_ATTENDANCE_EVENTS)) {
      expect(isValidEventName(eventName)).toBe(true);
      expect(Object.values(EVENT_REGISTRY.TRAINER)).toContain(eventName);
    }
  });

  it('maps sessionType bidirectionally with PG attend_session_type_enum parity', () => {
    expect(toDbSessionType('General')).toBe('GENERAL');
    expect(toDbSessionType('PT')).toBe('PT');
    expect(toDbSessionType('Class')).toBe('CLASS');
    expect(toWireSessionType('GENERAL')).toBe('General');
    expect(toWireSessionType('PT')).toBe('PT');
    expect(toWireSessionType('CLASS')).toBe('Class');
  });

  it('exposes complete canonical 8-state mock catalog, TZ rollover, masking, and PII-free RAG', () => {
    expect(Object.keys(MEMBER_ATTEND_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(MEMBER_ATTEND_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    const listMd = mapMemberAttendanceListToRag(MEMBER_ATTEND_ACTIVE_DATA);
    expect(listMd).toContain('Rahul Sharma [PT]');
    expect(listMd).not.toContain('3210');
    expect(mapMemberAttendanceStatsToRag(MEMBER_ATTEND_ACTIVE_STATS)).toContain('Member Check-Ins: 2');
    expect(mapMemberAttendanceBasicsToRag([{ id: 'm1', name: 'Rahul Sharma', phone: '******3210' }])).not.toContain('3210');
    expect(resolveMemberAttendanceDateBounds('TODAY', new Date('2026-12-28T20:00:00.000Z'), 'Asia/Kolkata').today).toBe('2026-12-29');
    expect(maskMemberPhone('9876543210')).toBe('******3210');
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
    expect(new MemberAttendanceUnauthenticatedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.UNAUTHORIZED, statusCode: HttpStatus.UNAUTHORIZED });
    expect(new MemberAttendanceStaffMissingException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.NOT_FOUND, statusCode: HttpStatus.NOT_FOUND });
    expect(new MemberAttendanceMemberNotFoundException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.NOT_FOUND, statusCode: HttpStatus.NOT_FOUND });
    expect(new MemberAttendanceMemberNotAssignedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.FORBIDDEN, statusCode: HttpStatus.FORBIDDEN });
    expect(new MemberAttendanceRecordNotFoundException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.NOT_FOUND, statusCode: HttpStatus.NOT_FOUND });
    expect(new MemberAttendanceForbiddenRecordException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.FORBIDDEN, statusCode: HttpStatus.FORBIDDEN });
    expect(new MemberAttendanceInvalidPayloadException('Bad payload').getResponse()).toMatchObject({ error: ERROR_CATEGORIES.VALIDATION_ERROR, statusCode: HttpStatus.BAD_REQUEST });
    expect(new MemberAttendanceInvalidTimeRangeException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.VALIDATION_ERROR, statusCode: HttpStatus.BAD_REQUEST });
    expect(new MemberAttendanceAlreadyRecordedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.CONFLICT, statusCode: HttpStatus.CONFLICT });
    expect(new MemberAttendanceAlreadyCheckedOutException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.CONFLICT, statusCode: HttpStatus.CONFLICT });
  });

  it('escapes SQL LIKE/ILIKE wildcard metacharacters safely', () => {
    expect(escapeLikePattern('100%_test\\name')).toBe('100\\%\\_test\\\\name');
  });
});
