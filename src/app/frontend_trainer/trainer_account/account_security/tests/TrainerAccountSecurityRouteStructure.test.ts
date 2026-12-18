import { describe, expect, it } from 'vitest';
import { moduleMockNamespace } from '@/app/frontend_trainer/trainer_account/account_security/tests/harness/bootstrap';
describe('account_security module boundary', () => {
 it('owns a unique module-local mock namespace', () => { expect(moduleMockNamespace).toBe('account_security'); });
});
