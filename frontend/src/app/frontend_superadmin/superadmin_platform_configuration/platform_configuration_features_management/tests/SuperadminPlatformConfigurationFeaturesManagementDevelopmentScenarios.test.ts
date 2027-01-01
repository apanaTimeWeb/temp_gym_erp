import { StatusCodes } from 'http-status-codes';
import { getResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { superadminFeaturesHandlers as superadminFeaturesHandlers } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/mocks/handlers/SuperadminPlatformConfigurationFeaturesManagementMockHandlers';
import { createSuperadminPlatformConfigurationFeaturesManagementDevelopmentHandler } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/mocks/scenarios/superadmin_platform_configuration_features_management_development.scenarios';

import type { SuperadminPlatformConfigurationFeaturesManagementDevelopmentScenario } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/mocks/scenarios/superadmin_platform_configuration_features_management_development.scenarios';


const read = superadminFeaturesHandlers.find(handler => handler.info.method === 'GET' && typeof handler.info.path === 'string' && !/export|download/i.test(handler.info.path));
const path = read && typeof read.info.path === 'string' ? read.info.path.replace(/^\*/, '').replace(/:(\w+)/g, 'fixture-id') : '';
function request() { return new Request(new URL(path, window.location.origin)); }
async function response(scenario: SuperadminPlatformConfigurationFeaturesManagementDevelopmentScenario) { return getResponse([createSuperadminPlatformConfigurationFeaturesManagementDevelopmentHandler(() => scenario)], request()); }
function arrays(value: unknown): unknown[][] {
 if (Array.isArray(value)) return [value];
 if (value && typeof value === 'object') return Object.values(value).flatMap(arrays);
 return [];
}
describe('SuperadminPlatformConfigurationFeaturesManagement isolated development scenarios', () => {
 it('resolves the same local read contract as the original feature handler', async () => {
  expect(read).toBeDefined();
  const original = await getResponse(superadminFeaturesHandlers, request());
  expect(original?.status).toBe(StatusCodes.OK);
  const active = await response('ACTIVE');
  expect(active?.status).toBe(original?.status);
  const originalBody = await original?.json();
  const activeBody = await active?.json();
  expect(originalBody?.success).toBe(true);
  expect(activeBody?.success).toBe(true);
  expect(activeBody?.data).toEqual(originalBody?.data);
 });
 it('returns an empty collection response through the local network handler', async () => {
  const empty = await response('EMPTY');
  expect(empty).toBeDefined();
  const body = await empty?.json();
  expect(body.success).toBe(true);
  for (const array of arrays(body.data)) expect(array).toHaveLength(0);
 });
 it('returns canonical server and authorization failures without executing the underlying handler', async () => {
  const server = await response('SERVER_500');
  expect(server?.status).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
  expect(await server?.json()).toMatchObject({ success: false, data: null, statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'INTERNAL_SERVER_ERROR' });
  const denied = await response('UNAUTHORIZED');
  expect(denied?.status).toBe(StatusCodes.UNAUTHORIZED);
  expect(await denied?.json()).toMatchObject({ success: false, data: null, statusCode: StatusCodes.UNAUTHORIZED, errorCode: 'UNAUTHORIZED' });
 });
});
