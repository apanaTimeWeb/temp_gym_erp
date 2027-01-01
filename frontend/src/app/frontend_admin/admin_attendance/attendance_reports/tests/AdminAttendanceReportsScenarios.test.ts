// RESPONSIBILITY: Verifies canonical UUID requestIds, StatusCodes, and error categories across report MSW scenarios.
// DATA FLOW: scenario factory → MSW probe → canonical ApiResponse assertions.

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { adminFeatureMockServer as server } from '@/app/frontend_admin/admin_attendance/attendance_reports/tests/harness/bootstrap';
import {
  ADMIN_ATTENDANCE_REPORTS_ANALYTICS_SCENARIOS,
  createAdminAttendanceReportsAnalyticsScenarioHandler,
} from '@/app/frontend_admin/admin_attendance/attendance_reports/mocks/scenarios/admin_attendance_reports.scenarios';

const probeUrl = 'https://admin-scenario.test/admin_attendance/attendance_reports';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('admin_attendance/attendance_reports canonical MSW scenarios', () => {
  it('declares five canonical scenario IDs', () => {
    expect(Object.keys(ADMIN_ATTENDANCE_REPORTS_ANALYTICS_SCENARIOS)).toEqual([
      'ACTIVE',
      'EMPTY',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
    ]);
  });

  it('returns UUIDv4 requestId for EMPTY scenario', async () => {
    server.use(createAdminAttendanceReportsAnalyticsScenarioHandler('EMPTY', probeUrl, { emptyData: { attendanceSummary: [], attendanceHeatmap: [] } }));
    const res = await fetch(probeUrl);
    const body = await res.json() as { success: boolean; requestId: string };
    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  it.each([
    ['SERVER_500', 500, 'ERR_INTERNAL', 'INTERNAL_SERVER_ERROR'],
    ['TIMEOUT', 504, 'ERR_TIMEOUT', 'GATEWAY_TIMEOUT'],
    ['UNAUTHORIZED', 401, 'ERR_UNAUTHORIZED', 'UNAUTHORIZED'],
  ] as const)('returns canonical failure envelope for %s', async (scenario, status, errorCode, errorCategory) => {
    server.use(createAdminAttendanceReportsAnalyticsScenarioHandler(scenario, probeUrl, { timeoutDelayMs: 0 }));
    const res = await fetch(probeUrl);
    const body = await res.json() as { success: boolean; data: null; error: string; errorCode: string; statusCode: number; requestId: string };
    expect(res.status).toBe(status);
    expect(body.success).toBe(false);
    expect(body.data).toBeNull();
    expect(body.error).toBe(errorCategory);
    expect(body.errorCode).toBe(errorCode);
    expect(body.statusCode).toBe(status);
    expect(body.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });
});
