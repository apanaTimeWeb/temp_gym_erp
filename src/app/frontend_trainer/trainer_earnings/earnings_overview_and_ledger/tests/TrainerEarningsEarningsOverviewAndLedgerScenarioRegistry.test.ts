import { describe, expect, it } from 'vitest';
import { createTrainerEarningsEarningsOverviewAndLedgerScenarioRegistry } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/mocks/scenarios/trainer_earnings_earnings_overview_and_ledger.scenarios';

describe('earnings_overview_and_ledger MSW scenario registry', () => {
  it('registers every canonical success, empty, error, timeout, and authorization scenario', () => {
    const registry = createTrainerEarningsEarningsOverviewAndLedgerScenarioRegistry('/scenario-test', { records: [{ id: 'fixture-1' }], total: 1 });
    expect(Object.keys(registry)).toEqual([
      'ACTIVE_RECORDS',
      'EMPTY_DATA',
      'SERVER_500_ERROR',
      'NETWORK_TIMEOUT',
      'UNAUTHORIZED_401',
      'FORBIDDEN_403',
    ]);
  });
});
