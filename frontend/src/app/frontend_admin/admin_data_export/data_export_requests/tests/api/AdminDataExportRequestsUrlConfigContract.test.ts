// RESPONSIBILITY: Verifies Rule 11 strict route & API endpoint contract for data_export_requests.
// DATA FLOW: url_config constants -> contract test assertions.

import { describe, expect, it } from 'vitest';
import {
  ADMIN_DATA_EXPORT_API,
  ADMIN_DATA_EXPORT_ROUTES,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/config/admin_data_export_requests.url_config';

describe('AdminDataExportRequests Rule 11 URL contract', () => {
  it('exports strict ROUTES and /api/v1/admin/data-export API prefix', () => {
    expect(ADMIN_DATA_EXPORT_ROUTES.root).toBe('/frontend_admin/admin_data_export/data_export_requests');
    expect(ADMIN_DATA_EXPORT_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_DATA_EXPORT_API.requests).toBe('/api/v1/admin/data-export/requests');
    expect(ADMIN_DATA_EXPORT_API.branches).toBe('/api/v1/admin/data-export/branches');
  });
});
