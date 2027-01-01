// RESPONSIBILITY: Provides deterministic 8-state mock scenario catalog for gyms-branches-directory offline tests (Rule 113 & Gate 9).
// FLOW: Unit/Contract specs & harness -> ADMIN_GYMS_BRANCHES_MOCK_SCENARIOS -> never imported by production code.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  BRANCH_DIRECTORY_ERROR_CODES,
  BranchMemberDirectoryStatus,
  BranchStaffDirectoryStatus,
  BranchStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

import type { AdminGymsBranchesDirectoryResponseDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-response.dto';

/** Realistic minor-unit sample branch fixture (18500000 paise = INR 185,000.00; Rule 101 anti-100x). */
export const MOCK_BRANCH_DIRECTORY_ITEM: AdminGymsBranchesDirectoryResponseDto = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Andheri East',
  branchCode: 'AE01',
  gstNumber: '27ABCDE1234F1Z1',
  address: 'Andheri East, Mumbai',
  location: 'Mumbai, Maharashtra',
  contactPhone: '***10',
  contactEmail: 'a***@example.com',
  openingTime: '06:00',
  closingTime: '22:00',
  maxCapacity: 600,
  currentOccupancy: 320,
  currency: 'INR',
  status: BranchStatus.ACTIVE,
  revenue: 18500000,
  expenses: 7200000,
  studentsCount: 420,
  staffCount: 18,
  revenueItems: [
    {
      id: '22222222-2222-4222-8222-222222222221',
      label: 'RCP-001',
      amount: 13200000,
      currency: 'INR',
      method: 'UPI',
      date: '2026-09-18',
    },
  ],
  expenseItems: [
    {
      id: '33333333-3333-4333-8333-333333333331',
      label: 'Payroll',
      amount: 4200000,
      currency: 'INR',
      category: 'Payroll',
      date: '2026-09-15',
    },
  ],
  staffList: [
    {
      id: '44444444-4444-4444-8444-444444444441',
      name: 'Rohit Mehta',
      role: 'Manager',
      shift: '06:00-14:00',
      status: BranchStaffDirectoryStatus.ACTIVE,
    },
  ],
  studentList: [
    {
      id: '55555555-5555-4555-8555-555555555551',
      name: 'Neha Verma',
      plan: 'Gold Annual',
      status: BranchMemberDirectoryStatus.ACTIVE,
      joinDate: '2026-02-04',
    },
  ],
};

/** Complete 8-state standalone mock scenario catalog mandated by Gate 9. */
export const ADMIN_GYMS_BRANCHES_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Branches loaded successfully.',
      data: [MOCK_BRANCH_DIRECTORY_ITEM],
      requestId: '66666666-6666-4666-8666-666666666601',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Branches loaded successfully.',
      data: [] as AdminGymsBranchesDirectoryResponseDto[],
      requestId: '66666666-6666-4666-8666-666666666602',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      statusCode: HttpStatus.UNAUTHORIZED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.UNAUTHENTICATED,
      message: 'Authentication required to access gym branches.',
      data: null,
      requestId: '66666666-6666-4666-8666-666666666603',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      statusCode: HttpStatus.FORBIDDEN,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      message: 'Access denied for this role.',
      data: null,
      requestId: '66666666-6666-4666-8666-666666666604',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      statusCode: HttpStatus.NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.NOT_FOUND,
      message: 'Branch was not found.',
      data: null,
      requestId: '66666666-6666-4666-8666-666666666605',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      statusCode: HttpStatus.BAD_REQUEST,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.INVALID_DATE_RANGE,
      message: 'A valid startDate and endDate (YYYY-MM-DD) are required for custom range.',
      data: null,
      validationErrors: [{ field: 'startDate', message: 'startDate must be formatted as YYYY-MM-DD.' }],
      requestId: '66666666-6666-4666-8666-666666666606',
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.QUERY_FAILED,
      message: 'Failed to load branch directory data.',
      data: null,
      requestId: '66666666-6666-4666-8666-666666666607',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      error: ERROR_CATEGORIES.TIMEOUT,
      errorCode: 'SYSTEM.UPSTREAM.TIMEOUT',
      message: 'Request timed out while querying branch analytics.',
      data: null,
      requestId: '66666666-6666-4666-8666-666666666608',
    },
  },
} as const;
