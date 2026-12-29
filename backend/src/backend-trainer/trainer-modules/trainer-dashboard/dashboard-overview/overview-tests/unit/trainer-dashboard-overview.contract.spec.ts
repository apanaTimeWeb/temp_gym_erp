// RESPONSIBILITY: Contract tests verifying completion rate, tenant-TZ windows, 8-state mocks, and RAG markdown (Rules 11, 71, 117).
// FLOW: Jest -> pure contract & domain assertions.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  computeCompletionRate,
  resolveDashboardDateWindow,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-domain/trainer-dashboard-overview.domain';
import {
  TrainerDashboardInvalidDateRangeException,
  TrainerDashboardStaffMissingException,
  TrainerDashboardUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-exceptions/trainer-dashboard-overview.exceptions';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-locales/hi/trainer-dashboard-overview-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-locales/hi/trainer-dashboard-overview-messages.json';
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

  it('includes canonical ERROR_CATEGORIES on every typed exception (Rule 64)', () => {
    const cases = [
      [new TrainerDashboardUnauthenticatedException(), HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED],
      [new TrainerDashboardStaffMissingException(), HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND],
      [new TrainerDashboardInvalidDateRangeException('bad range'), HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR],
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
