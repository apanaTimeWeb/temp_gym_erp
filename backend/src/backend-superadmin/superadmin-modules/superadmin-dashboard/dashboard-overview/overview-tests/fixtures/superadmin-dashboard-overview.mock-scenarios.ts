// RESPONSIBILITY: Canonical 8-state offline mock response catalog for dashboard-overview (Rule 0I Gate 3).
// FLOW: Contract & offline tests -> DASHBOARD_OVERVIEW_MOCK_SCENARIOS -> exact FE envelope shape.

import { HttpStatus } from '@nestjs/common';

import type { SuperadminDashboardApiDataWire } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';

const SAMPLE_DATA: SuperadminDashboardApiDataWire = {
  metrics: {
    currency: 'INR',
    totalGyms: 2,
    activeGyms: 1,
    suspendedGyms: 0,
    trialGyms: 1,
    totalEndUsers: 120,
    monthlyRecurringRevenue: 500000,
    mrrDeltaPercent: 10,
    arrDeltaPercent: 10,
    arpu: 500000,
    revenueByTier: [{ plan: 'Pro', amount: 500000, currency: 'INR', tenantCount: 1 }],
    revenueByGeography: [{ region: 'Maharashtra', revenue: 500000, currency: 'INR' }],
    overdueInvoicesCount: 0,
    pendingRevenue: 0,
    recentOnboards: [],
    platformHealthScore: 80,
    trialsExpiringIn7Days: 1,
  },
  revenue: [{ month: 'Dec 2026', mrr: 500000, currency: 'INR' }],
  growth: [{ month: 'Dec 2026', gyms: 2 }],
};

/** Standard 8-state offline mock scenario catalog matching ApiSuccess/ApiFailure envelopes. */
export const DASHBOARD_OVERVIEW_MOCK_SCENARIOS = Object.freeze({
  success: {
    success: true as const,
    message: 'Dashboard overview loaded.',
    data: SAMPLE_DATA,
    requestId: '00000000-0000-4000-8000-000000001891',
  },
  empty: {
    success: true as const,
    message: 'Dashboard overview loaded.',
    data: {
      metrics: {
        currency: 'INR',
        totalGyms: 0,
        activeGyms: 0,
        suspendedGyms: 0,
        trialGyms: 0,
        totalEndUsers: 0,
        monthlyRecurringRevenue: 0,
        mrrDeltaPercent: 0,
        arrDeltaPercent: 0,
        arpu: 0,
        revenueByTier: [],
        revenueByGeography: [],
        overdueInvoicesCount: 0,
        pendingRevenue: 0,
        recentOnboards: [],
        trialsExpiringIn7Days: 0,
      },
      revenue: [],
      growth: [],
    },
    requestId: '00000000-0000-4000-8000-000000001892',
  },
  loading: {
    status: 'PENDING' as const,
    description: 'Client-side loading skeleton before HTTP 200 settles.',
  },
  validationError: {
    success: false as const,
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: 'DASHBOARD.DATE_RANGE.INVALID',
    message: 'Invalid dashboard date range.',
    data: null,
    validationErrors: [{ field: 'startDate', message: 'startDate must be YYYY-MM-DD' }],
    requestId: '00000000-0000-4000-8000-000000001893',
  },
  unauthenticated: {
    success: false as const,
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: 'DASHBOARD.AUTH.UNAUTHENTICATED',
    message: 'Authentication required.',
    data: null,
    requestId: '00000000-0000-4000-8000-000000001894',
  },
  notFound: {
    success: false as const,
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: 'SYSTEM.ROUTE.NOT_FOUND',
    message: 'Route not found.',
    data: null,
    requestId: '00000000-0000-4000-8000-000000001895',
  },
  conflict: {
    success: false as const,
    statusCode: HttpStatus.CONFLICT,
    errorCode: 'SYSTEM.REQUEST.CONFLICT',
    message: 'Conflict not applicable on read-only dashboard.',
    data: null,
    requestId: '00000000-0000-4000-8000-000000001896',
  },
  serverError: {
    success: false as const,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.INTERNAL.ERROR',
    message: 'Internal server error.',
    data: null,
    requestId: '00000000-0000-4000-8000-000000001897',
  },
} as const);
