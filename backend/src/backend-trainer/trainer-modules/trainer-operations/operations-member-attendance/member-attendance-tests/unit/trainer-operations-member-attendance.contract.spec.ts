// RESPONSIBILITY: Contract tests verifying EVENT_REGISTRY, sessionType enum mapping, 8-state mocks, TZ bounds, and PII-free RAG markdown (Rules 11, 50, 71, 95, 117).
// FLOW: Jest -> pure contract & domain assertions.

import { HttpStatus } from '@nestjs/common';

import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { MEMBER_ATTENDANCE_EVENTS } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';
import {
  maskMemberPhone,
  resolveMemberAttendanceDateBounds,
  toDbSessionType,
  toWireSessionType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-domain/trainer-operations-member-attendance.domain';
import {
  mapMemberAttendanceBasicsToRag,
  mapMemberAttendanceListToRag,
  mapMemberAttendanceStatsToRag,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-mappers/trainer-operations-member-attendance-rag.mapper';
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
});
