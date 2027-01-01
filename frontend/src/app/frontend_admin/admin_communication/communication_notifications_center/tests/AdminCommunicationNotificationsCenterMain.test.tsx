// RESPONSIBILITY: Integration tests for AdminCommunicationNotificationsCenterMain covering standalone EN/HI keys, h1 hierarchy, raw error redaction, and toast viewport.
// DATA FLOW: Real EN/HI locale JSON + QueryClient + ToastStore -> Main UI assertions.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_communication/communication_notifications_center/locales/admin_communication_notifications_center_en.json';
import hiMessages from '@/app/frontend_admin/admin_communication/communication_notifications_center/locales/admin_communication_notifications_center_hi.json';
import AdminCommunicationNotificationsCenterMain from '@/app/frontend_admin/admin_communication/communication_notifications_center/components/main_view/AdminCommunicationNotificationsCenterMain';
import { AdminNotificationsApi } from '@/app/frontend_admin/admin_communication/communication_notifications_center/api/admin_communication_notifications_center_api';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_communication/communication_notifications_center/state/useAdminCommunicationNotificationsCenterToastStore';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutWebSocketProvider', () => ({
  useAdminNavigationLayoutWebSocketEvent: () => false,
}));

vi.mock('@/app/frontend_admin/admin_communication/communication_notifications_center/api/admin_communication_notifications_center_api', () => ({
  AdminNotificationsApi: {
    fetchNotifications: vi.fn(),
    markNotificationAsRead: vi.fn(),
    markAllNotificationsAsRead: vi.fn(),
  },
}));

function renderMain(locale: 'en' | 'hi') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>
        <AdminCommunicationNotificationsCenterMain />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminCommunicationNotificationsCenterMain standalone EN/HI, redaction & toast viewport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });
  afterEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });

  it('redacts raw Error messages on fetch failure and renders dismissible toast viewport', async () => {
    vi.mocked(AdminNotificationsApi.fetchNotifications).mockRejectedValue(new Error('SQL secret stack leak'));
    renderMain('en');

    await screen.findByText('Unable to load notifications.');
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(document.body.textContent).not.toContain('SQL secret stack leak');

    act(() => useAdminNavigationLayoutToastStore.getState().showToast('Marked as read', 'success', 'notif-test-toast'));
    expect(screen.getByTestId('notifications-toast-viewport')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByTestId('notifications-toast-viewport')).toBeNull();
  });

  it('renders Hindi standalone view with semantic h1 and zero raw translation keys', async () => {
    vi.mocked(AdminNotificationsApi.fetchNotifications).mockResolvedValue({
      success: true,
      message: 'ok',
      data: [],
      requestId: '11111111-1111-4111-8111-111111111111',
    } as never);
    renderMain('hi');

    await screen.findByText('आप सभी नोटिफिकेशन देख चुके हैं!');
    expect(screen.getByRole('heading', { level: 1, name: 'सूचना केंद्र' })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/notifications\.(admin_|Admin|Notifications)|admin_communication_notifications_center\./);
  });
});
