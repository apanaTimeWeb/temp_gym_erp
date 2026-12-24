import { describe, expect, it } from 'vitest';
import {
  ADMIN_NOTIFICATIONS_API,
  ADMIN_NOTIFICATIONS_ROUTES,
} from '@/app/frontend_admin/admin_communication/communication_notifications_center/config/admin_communication_notifications_center.url_config';

describe('AdminCommunicationNotificationsCenter URL path segment boundary', () => {
  it('preserves the existing endpoint for an ordinary identifier', () => {
    expect(ADMIN_NOTIFICATIONS_API.markRead('valid-1')).toBe('/api/v1/admin/notifications/valid-1/read');
  });
  it('encodes separators, query and fragment delimiters in identifiers', () => {
    expect(ADMIN_NOTIFICATIONS_API.markRead('a/b?x#y')).toBe('/api/v1/admin/notifications/a%2Fb%3Fx%23y/read');
  });
  it.each(['', ' ', '.', '..'])('rejects empty or reserved identifier %s', (id) => {
    expect(() => ADMIN_NOTIFICATIONS_API.markRead(id)).toThrow(TypeError);
  });
  it('exports strict Rule 11 ROUTES and /api/v1/admin/notifications API contract', () => {
    expect(ADMIN_NOTIFICATIONS_ROUTES.root).toBe('/frontend_admin/admin_communication/communication_notifications_center');
    expect(ADMIN_NOTIFICATIONS_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_NOTIFICATIONS_API.base).toBe('/api/v1/admin/notifications');
    expect(ADMIN_NOTIFICATIONS_API.markAllRead).toBe('/api/v1/admin/notifications/read-all');
  });
});
