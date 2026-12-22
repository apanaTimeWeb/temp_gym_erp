// RESPONSIBILITY: Lists the required mock states for isolated membership_lifecycle behavior tests.
import { StatusCodes } from 'http-status-codes';

export const MANAGERPLANSMANAGEMENT_MOCK_SCENARIOS = {
  ACTIVE: { status: StatusCodes.OK, kind: 'success' },
  EMPTY: { status: StatusCodes.OK, kind: 'empty' },
  SERVER_500: { status: StatusCodes.INTERNAL_SERVER_ERROR, kind: 'server-error' },
  TIMEOUT: { status: 0, kind: 'network-timeout' },
  UNAUTHORIZED: { status: StatusCodes.UNAUTHORIZED, kind: 'unauthorized' },
  INVALID: { status: StatusCodes.OK, kind: 'invalid-payload' },
  CANCELLED: { status: 0, kind: 'cancelled-request' },
  RETRY: { status: StatusCodes.SERVICE_UNAVAILABLE, kind: 'retry-then-success' },
} as const;

export type ManagerMembershipLifecycleMockScenario = keyof typeof MANAGERPLANSMANAGEMENT_MOCK_SCENARIOS;

export function resolveManagerMembershipLifecycleMockScenario(value: string | null | undefined) {
  const key = (value ?? 'SUCCESS').toUpperCase() as keyof typeof MANAGERPLANSMANAGEMENT_MOCK_SCENARIOS;
  return Object.prototype.hasOwnProperty.call(MANAGERPLANSMANAGEMENT_MOCK_SCENARIOS, key)
    ? MANAGERPLANSMANAGEMENT_MOCK_SCENARIOS[key]
    : MANAGERPLANSMANAGEMENT_MOCK_SCENARIOS.ACTIVE;
}
