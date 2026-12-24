// RESPONSIBILITY: Verifies path segment encoding for verified Staff CRUD route definitions.
import { describe, expect, it } from 'vitest';
import { ADMIN_HR_STAFF_MANAGEMENT_API } from '@/app/frontend_admin/admin_hr/hr_staff_management/config/admin_hr_staff_management.url_config';

describe('staff ID path-segment escaping', () => {
  it('encodes slashes, fragments, queries and whitespace without changing the route template', () => {
    const identifier = 'branch/12?test# name';
    const encoded = 'branch%2F12%3Ftest%23%20name';
    expect(ADMIN_HR_STAFF_MANAGEMENT_API.staffGetOne(identifier)).toBe(`/api/v1/admin/hr/staff/${encoded}`);
    expect(ADMIN_HR_STAFF_MANAGEMENT_API.staffUpdate(identifier)).toBe(`/api/v1/admin/hr/staff/${encoded}`);
    expect(ADMIN_HR_STAFF_MANAGEMENT_API.staffDelete(identifier)).toBe(`/api/v1/admin/hr/staff/${encoded}`);
  });
});
