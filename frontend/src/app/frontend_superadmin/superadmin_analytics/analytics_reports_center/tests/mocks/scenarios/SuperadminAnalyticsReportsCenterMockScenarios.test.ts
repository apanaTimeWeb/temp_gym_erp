import { StatusCodes } from 'http-status-codes';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { SUPERADMIN_ANALYTICS_REPORTS_CENTER_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/config/superadmin_analytics_reports_center.url_config';
import { MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/mocks/fixtures/SuperadminAnalyticsReportsCenterMockFixtures';
import { createReportsCenterScenarioHandler, createReportsCenterEmptyScenarioData } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/mocks/scenarios/superadmin_analytics_reports_center.scenarios';


const activeData = JSON.parse(JSON.stringify(MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE));
const emptyData = createReportsCenterEmptyScenarioData(activeData);
const server = setupServer(createReportsCenterScenarioHandler(
  SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.BASE,
  (scenario) => scenario === 'ACTIVE' ? activeData : emptyData,
));
const requestScenario = (scenario: string) => fetch(`http://127.0.0.1${SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.BASE}?__mockScenario=${scenario}`);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('reports_center mock scenarios', () => {
  it('returns the fixture-shaped active success envelope', async () => {
    const response = await requestScenario('ACTIVE');
    const body = await response.json();
    expect(response.status).toBe(StatusCodes.OK);
    expect(body).toMatchObject({ success: true, data: activeData, requestId: expect.any(String) });
  });

  it('returns an empty payload derived from the owning fixture without inventing fields', async () => {
    const response = await requestScenario('EMPTY');
    const body = await response.json();
    expect(response.status).toBe(StatusCodes.OK);
    expect(body).toMatchObject({ success: true, data: emptyData, requestId: expect.any(String) });
  });

  it('returns the canonical server-failure envelope', async () => {
    const response = await requestScenario('SERVER_500');
    const body = await response.json();
    expect(response.status).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
    expect(body).toMatchObject({ success: false, data: null, errorCode: 'INTERNAL_SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: expect.any(String) });
  });

  it('simulates a network timeout/failure', async () => {
    await expect(requestScenario('TIMEOUT')).rejects.toThrow();
  });

  it('returns the canonical unauthorized envelope', async () => {
    const response = await requestScenario('UNAUTHORIZED');
    const body = await response.json();
    expect(response.status).toBe(StatusCodes.UNAUTHORIZED);
    expect(body).toMatchObject({ success: false, data: null, errorCode: 'UNAUTHORIZED', statusCode: StatusCodes.UNAUTHORIZED, requestId: expect.any(String) });
  });
});
