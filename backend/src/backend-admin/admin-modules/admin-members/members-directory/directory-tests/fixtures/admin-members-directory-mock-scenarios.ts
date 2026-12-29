// RESPONSIBILITY: Canonical 8-state mock scenario catalog for standalone testing of members-directory (Rules 0G, 113).
// FLOW: Unit tests & standalone harness -> MEMBERS_DIR_MOCK_SCENARIOS -> deterministic envelope assertions.

import { HttpStatus } from '@nestjs/common';

import {
  MEMBERS_DIR_ERROR_CODES,
  MEMBERS_DIR_MESSAGES,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';
import { MemberStatus } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/member.entity';

import type {
  AdminMembersSummaryWire,
  AdminMemberWire,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';

export type MembersDirScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

/** Deterministic sample member fixture (fake RFC UUIDs, zero real PII). */
export const MOCK_MEMBER_ITEM: AdminMemberWire = {
  id: '20000000-0000-4000-8000-000000000001',
  memberCode: 'MEM-0001',
  name: 'Fixture Member One',
  email: 'f***@example.test',
  phone: '98****3210',
  branchId: '10000000-0000-4000-8000-000000000001',
  branchName: 'Fixture Main Branch',
  planName: 'Annual Pro',
  status: MemberStatus.ACTIVE,
  joinDate: '2026-01-15',
  expiryDate: '2027-01-15',
  pendingAmountMinor: 150000,
  pendingAmount: 150000,
  currency: 'INR',
  gender: 'MALE',
  totalVisits: 42,
  isPT: true,
  assignedTrainerName: 'Fixture Trainer',
  isBlacklisted: false,
};

/** Deterministic sample summary fixture matching Rule 109 minor-unit metadata. */
export const MOCK_MEMBER_SUMMARY: AdminMembersSummaryWire = {
  totalMembers: 1,
  activeMembers: 1,
  expiredMembers: 0,
  pendingMembers: 1,
  expiringThisWeek: 0,
  expiringThisMonth: 0,
  totalOutstandingMinor: 150000,
  totalOutstanding: 150000,
  currency: 'INR',
  hasMixedCurrencies: false,
  newThisMonth: 0,
};

/** All 8 mandatory standalone test scenarios mirroring canonical ApiResponse<T> envelopes. */
export const MEMBERS_DIR_MOCK_SCENARIOS: Readonly<
  Record<MembersDirScenarioKey, Readonly<Record<string, unknown>>>
> = {
  ACTIVE: {
    success: true,
    message: MEMBERS_DIR_MESSAGES.LIST_LOADED,
    data: [MOCK_MEMBER_ITEM],
    meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: '30000000-0000-4000-8000-000000000001',
  },
  EMPTY: {
    success: true,
    message: MEMBERS_DIR_MESSAGES.LIST_LOADED,
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: '30000000-0000-4000-8000-000000000002',
  },
  UNAUTHORIZED: {
    success: false,
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: MEMBERS_DIR_ERROR_CODES.UNAUTHENTICATED,
    error: 'UNAUTHORIZED',
    message: MEMBERS_DIR_MESSAGES.ERR_UNAUTHENTICATED,
    data: null,
    requestId: '30000000-0000-4000-8000-000000000003',
  },
  FORBIDDEN: {
    success: false,
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    error: 'FORBIDDEN',
    message: 'Insufficient role permissions.',
    data: null,
    requestId: '30000000-0000-4000-8000-000000000004',
  },
  NOT_FOUND: {
    success: false,
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: MEMBERS_DIR_ERROR_CODES.NOT_FOUND,
    error: 'NOT_FOUND',
    message: MEMBERS_DIR_MESSAGES.ERR_NOT_FOUND,
    data: null,
    requestId: '30000000-0000-4000-8000-000000000005',
  },
  VALIDATION_ERROR: {
    success: false,
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: MEMBERS_DIR_ERROR_CODES.INVALID_EXPIRY_RANGE,
    error: 'BAD_REQUEST',
    message: MEMBERS_DIR_MESSAGES.ERR_INVALID_EXPIRY_RANGE,
    data: null,
    validationErrors: [{ field: 'expiryFrom', message: 'Invalid civil calendar date.' }],
    requestId: '30000000-0000-4000-8000-000000000006',
  },
  SERVER_500: {
    success: false,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: MEMBERS_DIR_ERROR_CODES.QUERY_FAILED,
    error: 'INTERNAL_SERVER_ERROR',
    message: MEMBERS_DIR_MESSAGES.ERR_QUERY_FAILED,
    data: null,
    requestId: '30000000-0000-4000-8000-000000000007',
  },
  TIMEOUT: {
    success: false,
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    errorCode: 'INFRA.QUERY.TIMEOUT',
    error: 'GATEWAY_TIMEOUT',
    message: 'Request timed out while querying member directory.',
    data: null,
    requestId: '30000000-0000-4000-8000-000000000008',
  },
};
