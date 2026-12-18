import { describe, expect, it } from 'vitest';
import { moduleMockNamespace } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/tests/harness/bootstrap';
describe('earnings_overview_and_ledger module boundary', () => {
 it('owns a unique module-local mock namespace', () => { expect(moduleMockNamespace).toBe('earnings_overview_and_ledger'); });
});
