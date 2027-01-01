// RESPONSIBILITY: Contract tests for 8-state scenarios, endDate calculation, availability threshold & RAG markdown (Rules 95, 117).
// FLOW: Jest -> asserts offline invariants without requiring live PostgreSQL or Redis.

import {
  computePackageEndDate,
  escapePtLikePattern,
  isValidPtCivilDate,
  resolveTrainerAvailability,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-domain/manager-pt-assignments.domain';
import {
  mapPtAssignmentDetailToRag,
  mapPtKpisToRag,
  mapPtPackagesToRag,
  mapPtWorkloadToRag,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-mappers/manager-pt-assignments-rag.mapper';
import { toPtAssignmentWire } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-mappers/manager-pt-assignments.mapper';
import { PT_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-tests/fixtures/manager-pt-assignments-mock-scenarios';
import { buildSeededPtAssignmentRow } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-tests/harness/pt-assignments.seed';

describe('ManagerPtAssignments Contracts', () => {
  it('exposes all 8 canonical mock scenarios', () => {
    expect(Object.keys(PT_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });

  it('computes package endDate in UTC, validates civil dates, escapes ILIKE, and classifies trainer availability', () => {
    expect(isValidPtCivilDate('2026-02-31')).toBe(false);
    expect(isValidPtCivilDate('2024-02-29')).toBe(true);
    expect(() => computePackageEndDate('2026-02-31', 30)).toThrow();
    expect(escapePtLikePattern('100%_off\\x')).toBe('100\\%\\_off\\\\x');
    expect(computePackageEndDate('2026-12-01', 30)).toBe('2026-12-31');
    expect(resolveTrainerAvailability(14)).toBe('Available');
    expect(resolveTrainerAvailability(15)).toBe('Fully Booked');
  });

  it('guards invalid created_at Date instances in toPtAssignmentWire', () => {
    const wire = toPtAssignmentWire({ ...buildSeededPtAssignmentRow(), created_at: new Date('invalid'), start_date: null, end_date: null });
    expect(wire.startDate).toBe('1970-01-01');
  });

  it('renders RAG markdown projections cleanly across PT views', () => {
    const wire = toPtAssignmentWire(buildSeededPtAssignmentRow());
    expect(mapPtAssignmentDetailToRag(wire)).toContain('2/12');
    expect(mapPtKpisToRag({ totalActiveAssignments: 4, sessionsScheduledToday: 2, packagesExpiringSoon: 1, monthlyPtRevenue: 1200000, currency: 'INR', hasMixedCurrencies: false, currencyTotals: [] })).toContain('1200000');
    expect(mapPtWorkloadToRag([])).toContain('No trainers found.');
    expect(mapPtPackagesToRag([])).toContain('No packages found.');
  });
});
