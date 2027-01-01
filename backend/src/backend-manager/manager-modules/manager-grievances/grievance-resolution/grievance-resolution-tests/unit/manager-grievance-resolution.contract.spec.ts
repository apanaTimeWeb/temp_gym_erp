// RESPONSIBILITY: Contract verification for 8-state mock catalog, event names, date bounds, and RAG PII masking (Rules 50, 71, 101, 117).
// FLOW: Jest -> pure contract assertions over mappers, domain helpers, and mock fixtures.

import { EVENT_NAME_PATTERN } from '@/core/event-registry.constants';

import { MANAGER_GRIEVANCE_RESOLUTION_EVENTS } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution-events.constants';
import { GrievanceDateFilter } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution.constants';
import {
  canResolveGrievanceStatus,
  deriveGrievanceSubject,
  isValidGrievanceCivilDate,
  resolveGrievanceDateBounds,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-domain/manager-grievance-resolution.domain';
import {
  mapGrievanceDetailToRag,
  mapGrievanceListToRag,
  mapGrievanceStatsToRag,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-mappers/manager-grievance-resolution-rag.mapper';
import { toGrievanceWire } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-mappers/manager-grievance-resolution.mapper';
import {
  GrievanceCategory,
  GrievanceStatus,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';
import { GRIEVANCE_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-tests/fixtures/manager-grievance-resolution-mock-scenarios';

describe('ManagerGrievanceResolution Contracts', () => {
  it('exposes all 8 standard mock scenario keys', () => {
    expect(Object.keys(GRIEVANCE_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('uses strict 3-part SCREAMING_SNAKE_CASE event names (Rule 50)', () => {
    for (const evt of Object.values(MANAGER_GRIEVANCE_RESOLUTION_EVENTS)) {
      expect(EVENT_NAME_PATTERN.test(evt)).toBe(true);
    }
  });

  it('computes tenant-TZ date bounds deterministically without UTC/local drift (Rule 71)', () => {
    const now = new Date('2026-12-26T10:00:00.000Z');
    expect(resolveGrievanceDateBounds(GrievanceDateFilter.THIS_MONTH, undefined, undefined, 'Asia/Kolkata', now)).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-26',
    });
    expect(resolveGrievanceDateBounds(GrievanceDateFilter.LAST_MONTH, undefined, undefined, 'Asia/Kolkata', now)).toEqual({
      startDate: '2026-11-01',
      endDate: '2026-11-30',
    });
    expect(resolveGrievanceDateBounds(GrievanceDateFilter.THIS_YEAR, undefined, undefined, 'Asia/Kolkata', now)).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    });
  });

  it('enforces resolvable state transitions and safe subject derivation', () => {
    expect(canResolveGrievanceStatus(GrievanceStatus.OPEN)).toBe(true);
    expect(canResolveGrievanceStatus(GrievanceStatus.RESOLVING)).toBe(true);
    expect(canResolveGrievanceStatus(GrievanceStatus.INVESTIGATING)).toBe(true);
    expect(canResolveGrievanceStatus(GrievanceStatus.RESOLVED)).toBe(false);
    expect(canResolveGrievanceStatus(GrievanceStatus.CLOSED)).toBe(false);
    expect(deriveGrievanceSubject('A'.repeat(250))).toHaveLength(160);
  });

  it('masks member names in RAG Markdown projections (Rule 117)', () => {
    const ticket = {
      id: '33333333-3333-4333-8333-333333333333',
      memberName: 'Rahul Sharma',
      category: GrievanceCategory.HYGIENE,
      subject: 'Washroom issue',
      issue: 'Washroom smells bad',
      status: GrievanceStatus.OPEN,
      loggedAt: '2026-12-20T08:30:00.000Z',
    };
    const listMd = mapGrievanceListToRag([ticket]);
    const detailMd = mapGrievanceDetailToRag(ticket);
    expect(listMd).not.toContain('Rahul Sharma');
    expect(listMd).toContain('R*** S***');
    expect(detailMd).not.toContain('Rahul Sharma');
    expect(mapGrievanceStatsToRag({ total: 5, open: 2, resolving: 1, investigating: 0, resolved: 0, closed: 2 })).toContain('- Total: 5');
  });

  it('validates civil calendar dates strictly and guards invalid Date objects in wire mapping', () => {
    expect(isValidGrievanceCivilDate('2026-02-28')).toBe(true);
    expect(isValidGrievanceCivilDate('2024-02-29')).toBe(true);
    expect(isValidGrievanceCivilDate('2026-02-31')).toBe(false);
    expect(isValidGrievanceCivilDate('2026-13-01')).toBe(false);

    const invalidDate = new Date('invalid');
    const wire = toGrievanceWire({
      id: '33333333-3333-4333-8333-333333333333',
      gymId: '11111111-1111-4111-8111-111111111111',
      branchId: '22222222-2222-4222-8222-222222222222',
      memberId: null,
      memberName: 'Rahul Sharma',
      category: GrievanceCategory.HYGIENE,
      subject: 'Washroom issue',
      description: 'Washroom smells bad',
      status: GrievanceStatus.CLOSED,
      resolutionNote: 'Done',
      resolvedById: null,
      createdAt: invalidDate,
      resolvedAt: invalidDate,
      updatedAt: invalidDate,
    });
    expect(wire.loggedAt).toBe('');
    expect(wire.resolvedAt).toBeUndefined();
  });
});
