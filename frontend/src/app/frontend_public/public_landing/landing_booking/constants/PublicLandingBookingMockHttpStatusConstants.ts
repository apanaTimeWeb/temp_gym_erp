// RESPONSIBILITY: Defines HTTP status codes used by PublicLanding-owned MSW handlers.
import { StatusCodes } from 'http-status-codes';

/** Named status codes from http-status-codes for deterministic feature mock responses. */
export const PUBLIC_LANDING_MOCK_HTTP_STATUS = {
  CREATED: StatusCodes.CREATED,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  CONFLICT: StatusCodes.CONFLICT,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  UNPROCESSABLE_ENTITY: StatusCodes.UNPROCESSABLE_ENTITY,
  SERVICE_UNAVAILABLE: StatusCodes.SERVICE_UNAVAILABLE,
} as const;
