// RESPONSIBILITY: Canonical 8-state mock scenario catalog for reports-overview (Gate 8).
// FLOW: Unit tests / standalone harness -> validates all 8 canonical ApiResponse states.

import { HttpStatus } from '@nestjs/common';

import type { ReportSummaryWireData } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-types/manager-reports-overview.types';

/** Deterministic synthetic UUIDs for unit tests and read-only harness helpers. */
export const REPORTS_OVERVIEW_SEED_IDS = {
  GYM_ID: '11111111-1111-4111-8111-111111112701',
  BRANCH_ID: '22222222-2222-4222-8222-222222222701',
  USER_ID: '33333333-3333-4333-8333-333333332701',
  SESSION_ID: '44444444-4444-4444-8444-444444442701',
  REQUEST_ID: '55555555-5555-4555-8555-555555552701',
} as const;

export const SAMPLE_REPORT_SUMMARY: ReportSummaryWireData = {
  kpis: {
    totalRevenue: 500000,
    totalMembers: 100,
    avgAttendanceRate: 78.5,
    totalExpenses: 200000,
    netProfit: 300000,
    newMembersThisMonth: 12,
    churnRate: 4.0,
    activeMembers: 85,
  },
  revenueData: [{ month: '2026-12', revenue: 500000, expenses: 200000, profit: 300000 }],
  attendanceData: [{ date: '2026-12-26', present: 60, absent: 15, rate: 80 }],
  memberChurnData: [{ month: '2026-12', newMembers: 12, churned: 4, active: 85 }],
  expenseBreakdown: [{ category: 'Rent', amount: 200000, percentage: 100 }],
  trainerPerformance: [],
  branchComparisons: [
    {
      gymBranch: 'Koregaon Park',
      monthlyRevenue: 500000,
      activeMembers: 85,
      attendanceRate: 78.5,
      trainerUtilization: 0,
      isCurrentBranch: true,
      status: 'EXCELLING',
    },
  ],
};

/** All 8 canonical API mock states required by Freeze Gate 9. */
export const REPORTS_OVERVIEW_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Reports summary fetched successfully.',
    data: SAMPLE_REPORT_SUMMARY,
    requestId: REPORTS_OVERVIEW_SEED_IDS.REQUEST_ID,
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'Reports summary fetched successfully.',
    data: {
      ...SAMPLE_REPORT_SUMMARY,
      kpis: { ...SAMPLE_REPORT_SUMMARY.kpis, totalRevenue: 0, totalMembers: 0, activeMembers: 0, totalExpenses: 0, netProfit: 0 },
      revenueData: [],
      attendanceData: [],
      memberChurnData: [],
      expenseBreakdown: [],
    },
    requestId: REPORTS_OVERVIEW_SEED_IDS.REQUEST_ID,
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication is required.',
    error: 'UNAUTHORIZED',
    errorCode: 'REPORTS.AUTH.UNAUTHENTICATED',
    data: null,
    requestId: REPORTS_OVERVIEW_SEED_IDS.REQUEST_ID,
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'Manager role is required.',
    error: 'FORBIDDEN',
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    data: null,
    requestId: REPORTS_OVERVIEW_SEED_IDS.REQUEST_ID,
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Resource not found.',
    error: 'NOT_FOUND',
    errorCode: 'CORE.RESOURCE.NOT_FOUND',
    data: null,
    requestId: REPORTS_OVERVIEW_SEED_IDS.REQUEST_ID,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'Provide valid startDate and endDate where startDate is not after endDate.',
    error: 'VALIDATION_ERROR',
    errorCode: 'REPORTS.SUMMARY.INVALID_DATE_RANGE',
    data: null,
    requestId: REPORTS_OVERVIEW_SEED_IDS.REQUEST_ID,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Unable to load reports summary right now.',
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'REPORTS.QUERY.FAILED',
    data: null,
    requestId: REPORTS_OVERVIEW_SEED_IDS.REQUEST_ID,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Request timed out while loading reports.',
    error: 'TIMEOUT',
    errorCode: 'CORE.REQUEST.TIMEOUT',
    data: null,
    requestId: REPORTS_OVERVIEW_SEED_IDS.REQUEST_ID,
  },
} as const;
