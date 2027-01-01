// RESPONSIBILITY: Provides the Manager application's named HTTP status constants mapped from canonical StatusCodes.

import { StatusCodes } from 'http-status-codes';

/**
 * @description Defines the HTTP status codes consumed by Manager frontend error-path handlers and tests.
 * @dependencies Uses `StatusCodes` from `http-status-codes` so numeric HTTP status literals are never duplicated.
 * @edge-case Keeps status values centralized and aligned with backend ApiResponse contracts.
 */
export const MANAGER_HTTP_STATUS = {
  CONFLICT: StatusCodes.CONFLICT,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;
