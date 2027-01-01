// RESPONSIBILITY: Owns module-local MSW branch reference handling for Admin hr.
// DATA FLOW: AdminHrBranchReferenceApi → module-owned handler → module-owned fixture.

import { http, HttpResponse } from 'msw';
import { MOCK_HR_BRANCH_REFERENCES } from '@/app/frontend_admin/admin_hr/hr_staff_management/mocks/fixtures/AdminHrStaffManagementBranchReferenceMockFixtures';
import { ADMIN_HR_STAFF_MANAGEMENT_API } from '@/app/frontend_admin/admin_hr/hr_staff_management/config/admin_hr_staff_management.url_config';
export const adminHrBranchReferenceMockHandlers = [
  http.get(`*${ADMIN_HR_STAFF_MANAGEMENT_API.branchReference}`, ({ request }) => {
    const url = new URL(request.url);
    if (url.searchParams.get('consumer') !== 'hr') return;
    return HttpResponse.json({ success: true, message: 'Success', data: { items: MOCK_HR_BRANCH_REFERENCES }, requestId: globalThis.crypto.randomUUID() });
  }),
];
