// RESPONSIBILITY: Canonical 8-state mock scenario catalog for standalone testing of members-blacklist-management (Rules 0G, 113).
// FLOW: Unit tests & harness -> BLACKLIST_MOCK_SCENARIOS -> deterministic envelope assertions.

import { HttpStatus } from '@nestjs/common';

import {
  BLACKLIST_ERROR_CODES,
  BLACKLIST_MESSAGES,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';
import { BlacklistScope } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';

import type { BlacklistedMemberWire } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';

export type BlacklistScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

/** Synthetic fixture record (RFC UUIDs, zero real PII). */
export const MOCK_BLACKLIST_ENTRY: BlacklistedMemberWire = {
  id: '70000000-0000-4000-8000-000000000001',
  memberId: '70000000-0000-4000-8000-000000000002',
  memberCode: 'MEM-9001',
  memberName: 'Fixture Blocked Member',
  memberPhone: '98****3210',
  memberEmail: 'b***@example.test',
  reason: 'Repeated property damage at reception area',
  blacklistedBy: 'ADMIN',
  blacklistedAt: '2026-12-23',
  scope: BlacklistScope.GLOBAL,
  assignedGyms: ['all'],
  assignedGymNames: ['All Gyms'],
  isActive: true,
  liftedAt: null,
  history: [{ action: 'ADDED', actor: 'ADMIN', timestamp: '2026-12-23T00:00:00.000Z', note: 'Added via fixture' }],
};

/** All 8 mandatory standalone scenarios matching canonical ApiResponse<T> envelopes. */
export const BLACKLIST_MOCK_SCENARIOS: Readonly<
  Record<BlacklistScenarioKey, Readonly<Record<string, unknown>>>
> = {
  ACTIVE: {
    success: true,
    message: BLACKLIST_MESSAGES.LIST_LOADED,
    data: [MOCK_BLACKLIST_ENTRY],
    meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: '80000000-0000-4000-8000-000000000001',
  },
  EMPTY: {
    success: true,
    message: BLACKLIST_MESSAGES.LIST_LOADED,
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: '80000000-0000-4000-8000-000000000002',
  },
  UNAUTHORIZED: {
    success: false,
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: BLACKLIST_ERROR_CODES.UNAUTHENTICATED,
    error: 'UNAUTHORIZED',
    message: BLACKLIST_MESSAGES.ERR_UNAUTHENTICATED,
    data: null,
    requestId: '80000000-0000-4000-8000-000000000003',
  },
  FORBIDDEN: {
    success: false,
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: 'AUTH.ROLE.FORBIDDEN',
    error: 'FORBIDDEN',
    message: 'Insufficient role permissions.',
    data: null,
    requestId: '80000000-0000-4000-8000-000000000004',
  },
  NOT_FOUND: {
    success: false,
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: BLACKLIST_ERROR_CODES.NOT_FOUND,
    error: 'NOT_FOUND',
    message: BLACKLIST_MESSAGES.ERR_NOT_FOUND,
    data: null,
    requestId: '80000000-0000-4000-8000-000000000005',
  },
  VALIDATION_ERROR: {
    success: false,
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: BLACKLIST_ERROR_CODES.INVALID_SCOPE_BRANCHES,
    error: 'VALIDATION_ERROR',
    message: BLACKLIST_MESSAGES.ERR_INVALID_SCOPE_BRANCHES,
    data: null,
    validationErrors: [{ field: 'assignedGyms', message: 'Scope mismatch.' }],
    requestId: '80000000-0000-4000-8000-000000000006',
  },
  SERVER_500: {
    success: false,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: BLACKLIST_ERROR_CODES.QUERY_FAILED,
    error: 'INTERNAL_SERVER_ERROR',
    message: BLACKLIST_MESSAGES.ERR_QUERY_FAILED,
    data: null,
    requestId: '80000000-0000-4000-8000-000000000007',
  },
  TIMEOUT: {
    success: false,
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    errorCode: 'INFRA.QUERY.TIMEOUT',
    error: 'TIMEOUT',
    message: 'Request timed out while querying blacklist entries.',
    data: null,
    requestId: '80000000-0000-4000-8000-000000000008',
  },
};
