// RESPONSIBILITY: Complete 8-state mock scenario catalog for finance-staff-dues-management tests (Rules 109, 118).
// FLOW: Unit/contract specs -> deterministic offline fixtures (zero production imports, zero E2E/Selenium).

import { HttpStatus } from '@nestjs/common';

export const FIXTURE_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FIXTURE_BRANCH_ID = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_STAFF_ID = '22222222-2222-4222-8222-222222222221';
export const FIXTURE_DUE_ID_1 = '77777777-7777-4777-8777-777777777771';
export const FIXTURE_DUE_ID_2 = '77777777-7777-4777-8777-777777777772';
export const FIXTURE_ADMIN_USER_ID = '99999999-9999-4999-8999-999999999999';
export const FIXTURE_IDEMPOTENCY_KEY = '123e4567-e89b-42d3-a456-426614174000';

export const STAFF_DUES_MOCK_SCENARIOS = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, data: null },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: null },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, data: null, errorCode: 'STAFF_DUES.AUTH.UNAUTHENTICATED' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, data: null, errorCode: 'COMMON.AUTH.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, data: null, errorCode: 'STAFF_DUES.STAFF.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, data: null, errorCode: 'STAFF_DUES.AMOUNT.EXCEEDS_DUE' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, data: null, errorCode: 'STAFF_DUES.MUTATION.FAILED' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, data: null, errorCode: 'COMMON.TIMEOUT.REQUEST' },
} as const;
