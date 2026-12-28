// RESPONSIBILITY: Contract tests verifying completion rate, tenant-TZ windows, 8-state mocks, and RAG markdown (Rules 11, 71, 117).
// FLOW: Jest -> pure contract & domain assertions.

import { HttpStatus } from '@nestjs/common';

import {
  computeCompletionRate,
  resolveDashboardDateWindow,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-domain/trainer-dashboard-overview.domain';
import { mapDashboardStatsToRag } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-mappers/trainer-dashboard-overview-rag.mapper';
import {
  DASHBOARD_ACTIVE_DATA,
  DASHBOARD_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-tests/fixtures/trainer-dashboard-overview-mock-scenarios';

describe('TrainerDashboard Contracts', () => {
  it('computes honest completion rate, TZ windows, 8-state catalog, and clean RAG markdown', () => {
    expect(computeCompletionRate(0, 0)).toBe(0);
    expect(computeCompletionRate(3, 1)).toBe(75);
    const win = resolveDashboardDateWindow('last_month', undefined, undefined, new Date('2026-12-15T10:00:00.000Z'), 'Asia/Kolkata');
    expect(win.startDate).toBe('2026-11-01');
    expect(win.endDate).toBe('2026-11-30');
    const md = mapDashboardStatsToRag(DASHBOARD_ACTIVE_DATA);
    expect(md).toContain('Session Completion Rate: 75%');
    expect(md).toContain('Neha Gupta');
    expect(Object.keys(DASHBOARD_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(DASHBOARD_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
  });
});
