// RESPONSIBILITY: Defines regression tests for AdminGymsBranchesDirectoryScenarios.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_branches/branches_directory/tests/scenarios/AdminGymsBranchesDirectoryScenarios.test.ts)

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { adminFeatureMockServer as server } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/tests/harness/bootstrap';
import { ADMIN_BRANCHES_DIRECTORY_SCENARIOS, createAdminGymsBranchesDirectoryScenarioHandler } from "@/app/frontend_admin/admin_gyms/gyms_branches_directory/mocks/scenarios/admin_gyms_branches_directory.scenarios";

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const scenarioProbeUrl = 'https://admin-scenario.test/admin_branches/branches_directory';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('admin_branches/branches_directory canonical MSW scenarios', () => {
  it('declares the five canonical scenario choices', () => {
    expect(Object.keys(ADMIN_BRANCHES_DIRECTORY_SCENARIOS)).toEqual(['ACTIVE', 'EMPTY', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED']);
  });

  it('requires contract-shaped data for EMPTY', () => {
    expect(() => createAdminGymsBranchesDirectoryScenarioHandler('EMPTY', scenarioProbeUrl)).toThrow(/schema-correct emptyData/);
  });

  it.each([
    ['SERVER_500', StatusCodes.INTERNAL_SERVER_ERROR, 'ERR_INTERNAL'],
    ['TIMEOUT', StatusCodes.GATEWAY_TIMEOUT, 'ERR_TIMEOUT'],
    ['UNAUTHORIZED', StatusCodes.UNAUTHORIZED, 'ERR_UNAUTHORIZED'],
  ] as const)('returns a canonical failure envelope for %s', async (scenario, status, errorCode) => {
    server.use(createAdminGymsBranchesDirectoryScenarioHandler(scenario, scenarioProbeUrl, { timeoutDelayMs: 0 }));
    const response = await fetch(scenarioProbeUrl);
    const body = await response.json() as { success: boolean; data: unknown; error?: string; errorCode: string; statusCode: number; requestId: string };
    expect(response.status).toBe(status);
    expect(body.success).toBe(false);
    expect(body.data).toBeNull();
    expect(body.error).toBeTruthy();
    expect(body.errorCode).toBe(errorCode);
    expect(body.statusCode).toBe(status);
    expect(body.requestId).toMatch(UUID_V4_REGEX);
  });

  it('can return an explicitly supplied empty payload without guessing the API shape', async () => {
    server.use(createAdminGymsBranchesDirectoryScenarioHandler('EMPTY', scenarioProbeUrl, { emptyData: [] }));
    const response = await fetch(scenarioProbeUrl);
    const body = await response.json() as { success: boolean; data: unknown; requestId: string };
    expect(response.status).toBe(StatusCodes.OK);
    expect(body.success).toBe(true);
    expect(body.data).toEqual([]);
    expect(body.requestId).toMatch(UUID_V4_REGEX);
  });
});
