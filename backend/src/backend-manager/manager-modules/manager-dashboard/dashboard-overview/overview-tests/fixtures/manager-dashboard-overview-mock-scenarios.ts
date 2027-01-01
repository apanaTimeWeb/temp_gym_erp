// RESPONSIBILITY: 8-state standalone mock scenario catalog mirroring canonical ApiResponse<T> envelope (Gate 9, Rule 103).
// FLOW: Unit/contract tests & standalone harness -> deterministic ACTIVE/EMPTY/AUTH/VALIDATION/500/TIMEOUT responses.

import { HttpStatus } from '@nestjs/common';

import {
  DASHBOARD_OVERVIEW_ERROR_CODES,
  DASHBOARD_OVERVIEW_MESSAGES,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants';

import type { ManagerDashboardOverviewStatsWire } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';

export const DASHBOARD_OVERVIEW_SEED_IDS = {
  GYM_ID: '11111111-1111-4111-8111-111111111111',
  BRANCH_ID: '22222222-2222-4222-8222-222222222222',
  REQUEST_ID: '66666666-6666-4666-8666-666666666666',
} as const;

export const EMPTY_DASHBOARD_OVERVIEW: ManagerDashboardOverviewStatsWire = {
  totalMembers: 0,
  activeMembers: 0,
  newMembersThisMonth: 0,
  totalRevenue: 0,
  monthlyRevenue: 0,
  pendingPayments: 0,
  totalStaff: 0,
  activeStaff: 0,
  totalProducts: 0,
  lowStockCount: 0,
  totalInquiries: 0,
  newInquiries: 0,
  todayAttendance: 0,
  trainerAttendance: { present: 0, total: 0 },
  memberGrowth: [],
  revenueChart: [],
  membersByPlan: [],
  membersByStatus: { active: 0, pending: 0, expired: 0 },
  recentMembers: [],
  totalRecentMembers: 0,
  recentPayments: [],
  pendingPaymentsList: [],
  expiringMemberships: [],
  churnRate: 0,
  revenueGrowthPercent: 0,
  todayCollection: 0,
  frozenMembershipsCount: 0,
  totalPTRevenue: 0,
};

export const SAMPLE_DASHBOARD_OVERVIEW: ManagerDashboardOverviewStatsWire = {
  ...EMPTY_DASHBOARD_OVERVIEW,
  totalMembers: 20,
  activeMembers: 16,
  newMembersThisMonth: 4,
  totalRevenue: 300000,
  monthlyRevenue: 120000,
  pendingPayments: 50000,
  churnRate: 15,
  revenueGrowthPercent: 20,
};

export const DASHBOARD_OVERVIEW_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: DASHBOARD_OVERVIEW_MESSAGES.FETCHED,
      data: SAMPLE_DASHBOARD_OVERVIEW,
      requestId: DASHBOARD_OVERVIEW_SEED_IDS.REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: DASHBOARD_OVERVIEW_MESSAGES.FETCHED,
      data: EMPTY_DASHBOARD_OVERVIEW,
      requestId: DASHBOARD_OVERVIEW_SEED_IDS.REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Authentication is required to access dashboard overview.',
      data: null,
      error: 'Unauthorized',
      errorCode: DASHBOARD_OVERVIEW_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: DASHBOARD_OVERVIEW_SEED_IDS.REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: 'Insufficient role permissions for dashboard overview.',
      data: null,
      error: 'Forbidden',
      errorCode: 'AUTH.RBAC.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: DASHBOARD_OVERVIEW_SEED_IDS.REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: 'Dashboard overview resource not found.',
      data: null,
      error: 'Not Found',
      errorCode: 'DASHBOARD.OVERVIEW.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: DASHBOARD_OVERVIEW_SEED_IDS.REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Provided startDate must be on or before endDate in YYYY-MM-DD format.',
      data: null,
      error: 'Bad Request',
      errorCode: DASHBOARD_OVERVIEW_ERROR_CODES.INVALID_DATE_RANGE,
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: DASHBOARD_OVERVIEW_SEED_IDS.REQUEST_ID,
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'Unable to load dashboard overview metrics right now.',
      data: null,
      error: 'Internal Server Error',
      errorCode: DASHBOARD_OVERVIEW_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: DASHBOARD_OVERVIEW_SEED_IDS.REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false,
      message: 'Upstream request timed out while loading dashboard overview.',
      data: null,
      error: 'Gateway Timeout',
      errorCode: 'INFRA.HTTP.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: DASHBOARD_OVERVIEW_SEED_IDS.REQUEST_ID,
    },
  },
} as const;
