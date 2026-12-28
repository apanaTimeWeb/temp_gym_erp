// RESPONSIBILITY: Contract tests verifying EVENT_REGISTRY, 8-state mocks, timezone bounds, and PII-free RAG markdown (Rules 11, 50, 71, 117).
// FLOW: Jest -> pure contract & domain assertions.

import { HttpStatus } from '@nestjs/common';

import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { TRAINER_ATTENDANCE_EVENTS } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';
import {
  maskPhoneNumber,
  resolveAttendanceDateBounds,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-domain/trainer-operations-trainer-attendance.domain';
import {
  mapAttendanceListToRag,
  mapAttendanceStatsToRag,
  mapMembersBasicToRag,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-mappers/trainer-operations-trainer-attendance-rag.mapper';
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
});
