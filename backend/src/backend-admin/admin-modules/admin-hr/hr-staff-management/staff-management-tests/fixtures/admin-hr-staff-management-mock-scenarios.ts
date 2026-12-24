// RESPONSIBILITY: Canonical 8-state mock envelope catalog for hr-staff-management (Rule 101).
// FLOW: Contract tests & isolated harness -> ADMIN_HR_STAFF_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { HR_STAFF_ERROR_CODES } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-constants/admin-hr-staff-management.constants';
import {
  StaffGender,
  StaffSalaryType,
  StaffStatus,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';

const REQ_ID = '99999999-9999-4999-8999-999999999999';

export const ADMIN_HR_STAFF_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Staff directory loaded successfully.',
      data: {
        staff: [
          {
            id: '22222222-2222-4222-8222-222222222222',
            employeeId: 'EMP-001',
            name: 'Sample Manager',
            email: 'manager@test.example',
            phone: '9876543210',
            role: 'Manager',
            salary: 5000000,
            currency: 'INR',
            branch: 'Main Branch',
            primaryBranchId: '11111111-1111-4111-8111-111111111111',
            assignedBranches: ['11111111-1111-4111-8111-111111111111'],
            gender: StaffGender.MALE,
            aadhaar: '••••9012',
            advanceSalary: 0,
            currentDue: 0,
            joinDate: '2026-01-15',
            joiningDate: '2026-01-15',
            isActive: true,
            status: StaffStatus.ACTIVE,
            salaryType: StaffSalaryType.MONTHLY,
            certifications: [],
          },
        ],
        total: 1,
      },
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: REQ_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Staff directory loaded successfully.',
      data: { staff: [], total: 0 },
      meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: REQ_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const, message: 'Authentication required to manage staff records.',
      data: null, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: HR_STAFF_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED, requestId: REQ_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const, message: 'Verified tenant gym scope is required.',
      data: null, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING,
      statusCode: HttpStatus.FORBIDDEN, requestId: REQ_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const, message: 'Staff member was not found for this gym.',
      data: null, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: HR_STAFF_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND, requestId: REQ_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const, message: 'Invalid staff payload.',
      data: null, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED,
      statusCode: HttpStatus.BAD_REQUEST, requestId: REQ_ID,
      validationErrors: [{ field: 'salary', message: 'salary must not be less than 0' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const, message: 'Unable to load staff directory at this time.',
      data: null, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: HR_STAFF_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR, requestId: REQ_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const, message: 'Request timed out while loading staff directory.',
      data: null, error: ERROR_CATEGORIES.TIMEOUT, errorCode: 'SYSTEM.REQUEST.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT, requestId: REQ_ID,
    },
  },
} as const;
