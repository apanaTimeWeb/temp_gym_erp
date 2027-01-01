// RESPONSIBILITY: Defines executable, selectable transport and payload states for payroll/ledger MSW handlers.
import { StatusCodes } from 'http-status-codes';

export const MANAGERPAYROLLANDLEDGER_MOCK_SCENARIOS = {
  ACTIVE: { status: StatusCodes.OK, kind: 'success' },
  EMPTY: { status: StatusCodes.OK, kind: 'empty' },
  SERVER_500: { status: StatusCodes.INTERNAL_SERVER_ERROR, kind: 'server-error' },
  TIMEOUT: { status: StatusCodes.REQUEST_TIMEOUT, kind: 'request-timeout' },
  UNAUTHORIZED: { status: StatusCodes.UNAUTHORIZED, kind: 'unauthorized' },
  INVALID: { status: StatusCodes.OK, kind: 'invalid-payload' },
  CANCELLED: { status: 0, kind: 'client-abort' },
  RETRY: { status: StatusCodes.SERVICE_UNAVAILABLE, kind: 'retry-then-success' },
} as const;

export type ManagerPayrollAndLedgerMockScenario = keyof typeof MANAGERPAYROLLANDLEDGER_MOCK_SCENARIOS;

let activeScenario: ManagerPayrollAndLedgerMockScenario = 'ACTIVE';
const scenarioAttempts = new Map<string, number>();

export function setManagerPayrollAndLedgerMockScenario(scenario: ManagerPayrollAndLedgerMockScenario): void {
  activeScenario = scenario;
  scenarioAttempts.clear();
}

export function getManagerPayrollAndLedgerMockScenario(): ManagerPayrollAndLedgerMockScenario {
  return activeScenario;
}

export function nextManagerPayrollAndLedgerScenarioAttempt(key: string): number {
  const next = (scenarioAttempts.get(key) ?? 0) + 1;
  scenarioAttempts.set(key, next);
  return next;
}

export function resetManagerPayrollAndLedgerMockScenario(): void {
  activeScenario = 'ACTIVE';
  scenarioAttempts.clear();
}
