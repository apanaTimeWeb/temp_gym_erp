// RESPONSIBILITY: Defines regression tests for AdminFinanceBranchProfitAndLossScenarios.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_finance/finance_branch_profit_and_loss/tests/scenarios/AdminFinanceBranchProfitAndLossScenarios.test.ts)

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { adminFeatureMockServer as server } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/tests/harness/bootstrap';
import { ADMIN_FINANCE_PNL_REPORT_SCENARIOS, createAdminFinanceBranchProfitAndLossScenarioHandler } from "@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/mocks/scenarios/admin_finance_branch_profit_and_loss.scenarios";

const scenarioProbeUrl = 'https://admin-scenario.test/admin_finance/finance_branch_profit_and_loss';
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('admin_finance/finance_branch_profit_and_loss canonical MSW scenarios', () => {
  it('declares the five canonical scenario choices', () => {
    expect(Object.keys(ADMIN_FINANCE_PNL_REPORT_SCENARIOS)).toEqual(['ACTIVE', 'EMPTY', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED']);
  });

  it('requires contract-shaped data for EMPTY', () => {
    expect(() => createAdminFinanceBranchProfitAndLossScenarioHandler('EMPTY', scenarioProbeUrl)).toThrow(/schema-correct emptyData/);
  });

  it.each([
    ['SERVER_500', 500, 'INTERNAL_SERVER_ERROR', 'ERR_INTERNAL'],
    ['TIMEOUT', 504, 'GATEWAY_TIMEOUT', 'ERR_TIMEOUT'],
    ['UNAUTHORIZED', 401, 'UNAUTHORIZED', 'ERR_UNAUTHORIZED'],
  ] as const)('returns a canonical failure envelope for %s', async (scenario, status, errorLabel, errorCode) => {
    server.use(createAdminFinanceBranchProfitAndLossScenarioHandler(scenario, scenarioProbeUrl, { timeoutDelayMs: 0 }));
    const response = await fetch(scenarioProbeUrl);
    const body = await response.json() as { success: boolean; data: unknown; error: string; errorCode: string; statusCode: number; requestId: string };
    expect(response.status).toBe(status);
    expect(body.success).toBe(false);
    expect(body.data).toBeNull();
    expect(body.error).toBe(errorLabel);
    expect(body.errorCode).toBe(errorCode);
    expect(body.statusCode).toBe(status);
    expect(body.requestId).toMatch(UUID_V4_PATTERN);
  });

  it('can return an explicitly supplied empty payload without guessing the API shape', async () => {
    server.use(createAdminFinanceBranchProfitAndLossScenarioHandler('EMPTY', scenarioProbeUrl, { emptyData: [] }));
    const response = await fetch(scenarioProbeUrl);
    const body = await response.json() as { success: boolean; data: unknown; requestId: string };
    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toEqual([]);
    expect(body.requestId).toMatch(UUID_V4_PATTERN);
  });
});
