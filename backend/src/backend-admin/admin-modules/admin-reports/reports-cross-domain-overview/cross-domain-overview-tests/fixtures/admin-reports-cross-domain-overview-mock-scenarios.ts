// RESPONSIBILITY: 8-state deterministic mock scenario catalog for reports-cross-domain-overview (Rule 113).
// FLOW: Unit tests & offline harness -> zero external DB/network deps.

import { HttpStatus } from '@nestjs/common';

import {
  CROSS_DOMAIN_ERROR_CODES,
  CROSS_DOMAIN_MESSAGES,
} from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-constants/admin-reports-cross-domain-overview.constants';

export const CROSS_DOMAIN_OVERVIEW_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: CROSS_DOMAIN_MESSAGES.OVERVIEW_OK,
    data: {
      summary: {
        currencyCode: 'INR',
        totalMonthlyCollectionsMinor: 180000,
        collectionChangePercent: 20,
        activeMemberCount: 120,
        netNewMemberCount: 14,
        avgCheckInPercent: 75,
        peakWindowLabel: '18:00-19:00',
        networkHealthPercent: 100,
        operatingFacilityCount: 2,
      },
      monthlyTrends: [
        { month: '2026-12', revenueMinor: 180000, expensesMinor: 80000, profitMinor: 100000, checkIns: 450, newMembers: 16, netGrowth: 14 },
      ],
      branchBenchmarks: [
        { id: '11111111-1111-4111-8111-111111111111', name: 'Downtown Main', revenueMinor: 180000, activeMembers: 120, netGrowth: 14, occupancyPercent: 10, profitMarginPercent: 55.6 },
      ],
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: CROSS_DOMAIN_MESSAGES.OVERVIEW_OK,
    data: {
      summary: {
        currencyCode: 'INR',
        totalMonthlyCollectionsMinor: 0,
        collectionChangePercent: 0,
        activeMemberCount: 0,
        netNewMemberCount: 0,
        avgCheckInPercent: 0,
        peakWindowLabel: 'N/A',
        networkHealthPercent: 0,
        operatingFacilityCount: 0,
      },
      monthlyTrends: [],
      branchBenchmarks: [],
    },
  },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, errorCode: CROSS_DOMAIN_ERROR_CODES.UNAUTHENTICATED, message: CROSS_DOMAIN_MESSAGES.ERR_UNAUTHENTICATED },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, errorCode: 'AUTH.FORBIDDEN', message: 'Forbidden' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, errorCode: CROSS_DOMAIN_ERROR_CODES.BRANCH_NOT_FOUND, message: CROSS_DOMAIN_MESSAGES.ERR_BRANCH_NOT_FOUND },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, errorCode: 'VALIDATION.ERROR', message: 'Validation failed' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, errorCode: CROSS_DOMAIN_ERROR_CODES.QUERY_FAILED, message: CROSS_DOMAIN_MESSAGES.ERR_QUERY_FAILED },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, errorCode: CROSS_DOMAIN_ERROR_CODES.QUERY_FAILED, message: CROSS_DOMAIN_MESSAGES.ERR_QUERY_FAILED },
} as const;
