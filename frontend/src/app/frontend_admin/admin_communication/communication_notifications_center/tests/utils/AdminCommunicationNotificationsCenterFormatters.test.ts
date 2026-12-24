// RESPONSIBILITY: Defines regression tests for AdminCommunicationNotificationsCenterFormatters.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_communication/communication_notifications_center/tests/utils/AdminCommunicationNotificationsCenterFormatters.test.ts)

import { describe, expect, it } from 'vitest';
import { NOTIFICATION_SEVERITY } from '@/app/frontend_admin/admin_communication/communication_notifications_center/constants/AdminCommunicationNotificationsCenterConstants';
import { mapAdminNotificationToItem } from '@/app/frontend_admin/admin_communication/communication_notifications_center/utils/AdminCommunicationNotificationsCenterFormatters';

describe('mapAdminNotificationToItem', () => {
  it('maps an API notification to localized display state', () => {
    const item = mapAdminNotificationToItem({ id: 'da7f0dae-cb59-4f18-bf75-82ad62da87a4', title: 'Update', body: 'Body', severity: NOTIFICATION_SEVERITY.INFO, read: false, createdAt: '2026-09-30T10:00:00Z' }, 'en-IN');
    expect(item).toMatchObject({ id: 'da7f0dae-cb59-4f18-bf75-82ad62da87a4', text: 'Update', unread: true });
    expect(item.time).not.toBe('—');
  });
  it('uses a safe fallback for invalid timestamps', () => {
    expect(mapAdminNotificationToItem({ id: '2e03b6c9-fc36-4282-9182-2f63aa80e5bd', title: 'Update', body: 'Body', severity: NOTIFICATION_SEVERITY.INFO, read: true, createdAt: 'invalid' }, 'en-IN').time).toBe('—');
  });
});
