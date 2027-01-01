// RESPONSIBILITY: Lists the required mock states for isolated store_products_catalog behavior tests.
import { StatusCodes } from 'http-status-codes';

export const MANAGERSTOREPRODUCTSCATALOG_MOCK_SCENARIOS = {
  ACTIVE: { status: StatusCodes.OK, kind: 'success' },
  EMPTY: { status: StatusCodes.OK, kind: 'empty' },
  SERVER_500: { status: StatusCodes.INTERNAL_SERVER_ERROR, kind: 'server-error' },
  TIMEOUT: { status: 0, kind: 'network-timeout' },
  UNAUTHORIZED: { status: StatusCodes.UNAUTHORIZED, kind: 'unauthorized' },
  INVALID: { status: StatusCodes.OK, kind: 'invalid-payload' },
  CANCELLED: { status: 0, kind: 'cancelled-request' },
  RETRY: { status: StatusCodes.SERVICE_UNAVAILABLE, kind: 'retry-then-success' },
} as const;

export type ManagerStoreProductsCatalogMockScenario = keyof typeof MANAGERSTOREPRODUCTSCATALOG_MOCK_SCENARIOS;
