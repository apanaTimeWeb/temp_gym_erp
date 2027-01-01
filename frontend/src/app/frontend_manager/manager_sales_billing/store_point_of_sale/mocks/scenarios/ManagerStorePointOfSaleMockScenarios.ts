// RESPONSIBILITY: Lists the required mock states for isolated store_point_of_sale behavior tests.
import { StatusCodes } from 'http-status-codes';

export const MANAGERSTOREPOINTOFSALE_MOCK_SCENARIOS = {
  ACTIVE: { status: StatusCodes.OK, kind: 'success' },
  EMPTY: { status: StatusCodes.OK, kind: 'empty' },
  SERVER_500: { status: StatusCodes.INTERNAL_SERVER_ERROR, kind: 'server-error' },
  TIMEOUT: { status: 0, kind: 'network-timeout' },
  UNAUTHORIZED: { status: StatusCodes.UNAUTHORIZED, kind: 'unauthorized' },
  INVALID: { status: StatusCodes.OK, kind: 'invalid-payload' },
  CANCELLED: { status: 0, kind: 'cancelled-request' },
  RETRY: { status: StatusCodes.SERVICE_UNAVAILABLE, kind: 'retry-then-success' },
} as const;

export type ManagerStorePointOfSaleMockScenario = keyof typeof MANAGERSTOREPOINTOFSALE_MOCK_SCENARIOS;

/** Resolve an explicitly requested mock state; ACTIVE is the default production-like fixture state. */
export function resolveManagerStorePointOfSaleMockScenario(value: string | null) {
  const key = (value ?? 'ACTIVE').toUpperCase() as ManagerStorePointOfSaleMockScenario;
  return Object.prototype.hasOwnProperty.call(MANAGERSTOREPOINTOFSALE_MOCK_SCENARIOS, key)
    ? MANAGERSTOREPOINTOFSALE_MOCK_SCENARIOS[key]
    : MANAGERSTOREPOINTOFSALE_MOCK_SCENARIOS.ACTIVE;
}
