// RESPONSIBILITY: Lists the required mock states for isolated members_directory behavior tests.
import { StatusCodes } from 'http-status-codes';

export const MANAGERMEMBERSDIRECTORY_MOCK_SCENARIOS = {
  ACTIVE: { status: StatusCodes.OK, kind: 'success' },
  EMPTY: { status: StatusCodes.OK, kind: 'empty' },
  SERVER_500: { status: StatusCodes.INTERNAL_SERVER_ERROR, kind: 'server-error' },
  TIMEOUT: { status: 0, kind: 'network-timeout' },
  UNAUTHORIZED: { status: StatusCodes.UNAUTHORIZED, kind: 'unauthorized' },
  INVALID: { status: StatusCodes.OK, kind: 'invalid-payload' },
  CANCELLED: { status: 0, kind: 'cancelled-request' },
  RETRY: { status: StatusCodes.SERVICE_UNAVAILABLE, kind: 'retry-then-success' },
} as const;

export type ManagerMembersDirectoryMockScenario = keyof typeof MANAGERMEMBERSDIRECTORY_MOCK_SCENARIOS;

/** Resolves a named scenario into an explicit transport outcome for the owning MSW handler/tests. */
export function resolveManagerMembersDirectoryMockScenario(name: ManagerMembersDirectoryMockScenario) {
  const scenario = MANAGERMEMBERSDIRECTORY_MOCK_SCENARIOS[name];
  return {
    ...scenario,
    shouldSucceed: scenario.kind === 'success' || scenario.kind === 'empty',
    shouldRetry: scenario.kind === 'retry-then-success',
    shouldReject: scenario.kind === 'network-timeout' || scenario.kind === 'cancelled-request',
  };
}
