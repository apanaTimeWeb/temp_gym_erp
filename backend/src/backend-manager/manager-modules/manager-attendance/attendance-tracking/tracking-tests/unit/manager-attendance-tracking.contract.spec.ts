// RESPONSIBILITY: Contract tests for attendance-tracking DTO validation, enum mapping, PII masking, RAG & 8-state scenarios.
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

import { MANAGER_ATTENDANCE_TRACKING_EVENTS } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking-events.constants';
import { parseCheckInTimestamp } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-domain/manager-attendance-tracking.domain';
import { ManagerAttendanceListQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-dto/manager-attendance-tracking-query.dto';
import { MarkAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-dto/manager-attendance-tracking-write.dto';
import {
  mapAttendanceListToRag,
  mapMemberSnapshotsToRag,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-mappers/manager-attendance-tracking-rag.mapper';
import {
  toAttendanceWire,
  toMemberSnapshotWire,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-mappers/manager-attendance-tracking.mapper';
import { ATTENDANCE_TRACKING_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-tests/fixtures/manager-attendance-tracking-mock-scenarios';
import {
  buildSeededAttendanceRow,
  buildSeededMemberRow,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-tests/harness/attendance-tracking.seed';

describe('ManagerAttendanceTracking Contracts', () => {
  it('registers all emitted events in global EVENT_REGISTRY and covers 8 mock scenarios', () => {
    const allEvents = new Set<string>(Object.values(EVENT_REGISTRY.MANAGER));
    for (const evt of Object.values(MANAGER_ATTENDANCE_TRACKING_EVENTS)) {
      expect(allEvents.has(evt)).toBe(true);
    }
    expect(Object.keys(ATTENDANCE_TRACKING_MOCK_SCENARIOS)).toHaveLength(8);
  });

  it('validates query & command DTOs cleanly and converts IST check-in time to UTC', async () => {
    const q = plainToInstance(ManagerAttendanceListQueryDto, { status: 'ALL', range: '', limit: '10' });
    expect(q.status).toBeUndefined();
    expect(q.range).toBeUndefined();
    expect(await validate(q)).toHaveLength(0);

    const bad = plainToInstance(MarkAttendanceDto, { type: 'ALIEN', date: '26-12-2026' });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(2);

    const istUtc = parseCheckInTimestamp('09:00', '2026-12-26', 'Asia/Kolkata');
    expect(istUtc.toISOString()).toBe('2026-12-26T03:30:00.000Z');
  });

  it('maps wire DTO safely with UUID subject IDs & LATE parity, masks phone PII & renders RAG markdown', () => {
    const leaveWire = toAttendanceWire(buildSeededAttendanceRow({ status: 'ON_LEAVE', check_in_at: null }));
    expect(leaveWire.status).toBe('LEAVE');
    expect(leaveWire.memberId).toBe(buildSeededAttendanceRow().subject_id);
    expect(leaveWire.staffId).toBeUndefined();
    expect(mapAttendanceListToRag({ attendances: [leaveWire], total: 1 })).toContain('Amit Sharma');

    const lateWire = toAttendanceWire(buildSeededAttendanceRow({ status: 'LATE' }));
    expect(lateWire.status).toBe('LATE');

    const staffRow = buildSeededAttendanceRow({ subject_type: 'STAFF', member_name: null, staff_name: 'Karan Mehta' });
    const staffWire = toAttendanceWire(staffRow);
    expect(staffWire.staffId).toBe(staffRow.subject_id);
    expect(staffWire.memberId).toBeUndefined();

    const mem = toMemberSnapshotWire(buildSeededMemberRow());
    expect(mem.phone).toBe('••••••3210');
    expect(mapMemberSnapshotsToRag({ members: [mem] })).not.toContain('9876543210');
  });
});
