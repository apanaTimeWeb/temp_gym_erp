// RESPONSIBILITY: Standalone mock-server lifecycle for cross-domain report overview tests.
// DATA FLOW: adminReportsCrossDomainOverviewMockHandlers → MSW node server → Vitest / standalone harness.

import { setupServer } from 'msw/node';
import { adminReportsCrossDomainOverviewMockHandlers } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/mocks/handlers/AdminReportsCrossDomainOverviewMockHandlers';

export const adminFeatureMockServer = setupServer(...adminReportsCrossDomainOverviewMockHandlers);
export function startAdminFeatureMockServer(): void { adminFeatureMockServer.listen({ onUnhandledRequest: 'error' }); }
export function resetAdminFeatureMockServer(): void { adminFeatureMockServer.resetHandlers(); }
export function stopAdminFeatureMockServer(): void { adminFeatureMockServer.close(); }
export const adminFeatureScenarioHandlerCount = adminReportsCrossDomainOverviewMockHandlers.length;
