import { describe, expect, it } from 'vitest';
import { moduleMockNamespace } from '@/app/frontend_trainer/trainer_account/account_notifications/tests/harness/bootstrap';
describe('account_notifications module boundary', () => {
 it('owns a unique module-local mock namespace', () => { expect(moduleMockNamespace).toBe('account_notifications'); });
});
