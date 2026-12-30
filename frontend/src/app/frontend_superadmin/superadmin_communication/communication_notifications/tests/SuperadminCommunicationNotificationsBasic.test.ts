import { describe, expect, it } from 'vitest';
import { MOCK_SUPERADMIN_NOTIFICATIONS } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/mocks/fixtures/SuperadminCommunicationNotificationsMockFixtures';
import enMessages from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/locales/superadmin_communication_notifications_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/locales/superadmin_communication_notifications_hi.json';

describe('Superadmin Notifications fixture integrity', () => {
  it('retains all severity classes and initial read status', () => {
    expect(MOCK_SUPERADMIN_NOTIFICATIONS).toHaveLength(4);
    expect(MOCK_SUPERADMIN_NOTIFICATIONS.some(n => n.type === 'CRITICAL')).toBe(true);
    expect(MOCK_SUPERADMIN_NOTIFICATIONS.some(n => !n.read)).toBe(true);
  });

  it('includes {title} placeholder in ui.a11y_mark_notification_read for EN and HI locales (BUG-0047)', () => {
    expect(enMessages.superadmin_communication_notifications.ui.a11y_mark_notification_read).toContain('{title}');
    expect(hiMessages.superadmin_communication_notifications.ui.a11y_mark_notification_read).toContain('{title}');
    expect(hiMessages.superadmin_communication_notifications.ui.notifications).toBe('सूचनाएँ');
  });
});
