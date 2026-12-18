import { describe, expect, it } from 'vitest';
import { moduleMockNamespace } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/tests/harness/bootstrap';
describe('coaching_progress_comparison module boundary', () => {
 it('owns a unique module-local mock namespace', () => { expect(moduleMockNamespace).toBe('coaching_progress_comparison'); });
});
