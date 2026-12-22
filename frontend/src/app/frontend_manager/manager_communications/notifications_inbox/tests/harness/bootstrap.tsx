// RESPONSIBILITY: Exposes the isolated testing-library bootstrap for notifications_inbox.
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ManagerNotificationsInboxHarness } from '@/app/frontend_manager/manager_communications/notifications_inbox/tests/harness/ManagerNotificationsInboxHarness';

export function renderManagerNotificationsInbox(
  ui: ReactElement,
  options: Omit<RenderOptions, 'wrapper'> & { locale?: string; messages?: Record<string, unknown> } = {},
) {
  const { locale, messages, ...renderOptions } = options;
  return render(ui, {
    ...renderOptions,
    wrapper: ({ children }) => (
      <ManagerNotificationsInboxHarness locale={locale} messages={messages}>
        {children}
      </ManagerNotificationsInboxHarness>
    ),
  });
}
