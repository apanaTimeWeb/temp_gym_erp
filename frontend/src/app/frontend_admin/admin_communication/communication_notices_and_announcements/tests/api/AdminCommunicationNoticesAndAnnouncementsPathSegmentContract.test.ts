import { describe, expect, it } from 'vitest';
import {
  ADMIN_ANNOUNCEMENTS_API,
  ADMIN_ANNOUNCEMENTS_ROUTES,
} from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/config/admin_communication_notices_and_announcements.url_config';

describe('AdminCommunicationNoticesAndAnnouncements URL path segment boundary', () => {
  it('preserves the existing endpoint for an ordinary identifier', () => {
    expect(ADMIN_ANNOUNCEMENTS_API.detail('valid-1')).toBe('/api/v1/admin/announcements/valid-1');
  });
  it('encodes separators, query and fragment delimiters in identifiers', () => {
    expect(ADMIN_ANNOUNCEMENTS_API.detail('a/b?x#y')).toBe('/api/v1/admin/announcements/a%2Fb%3Fx%23y');
  });
  it.each(['', ' ', '.', '..'])('rejects empty or reserved identifier %s', (id) => {
    expect(() => ADMIN_ANNOUNCEMENTS_API.detail(id)).toThrow(TypeError);
  });
  it('exports strict Rule 11 ROUTES and /api/v1/admin/announcements API contract', () => {
    expect(ADMIN_ANNOUNCEMENTS_ROUTES.root).toBe('/frontend_admin/admin_communication/communication_notices_and_announcements');
    expect(ADMIN_ANNOUNCEMENTS_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_ANNOUNCEMENTS_ROUTES.gymBranchDirectory('Alpha Gym')).toBe('/frontend_admin/admin_gyms/gyms_branches_directory?search=Alpha%20Gym');
    expect(ADMIN_ANNOUNCEMENTS_API.base).toBe('/api/v1/admin/announcements');
    expect(ADMIN_ANNOUNCEMENTS_API.kpis).toBe('/api/v1/admin/announcements/kpis');
    expect(ADMIN_ANNOUNCEMENTS_API.pin('ann-1')).toBe('/api/v1/admin/announcements/ann-1/pin');
  });
});
