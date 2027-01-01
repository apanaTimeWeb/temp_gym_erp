// RESPONSIBILITY: Integration tests for AdminCommunicationNoticesAndAnnouncementsMain covering standalone EN/HI keys, h1 hierarchy, validation messages, raw error redaction, and toast viewport.
// DATA FLOW: Real EN/HI locale JSON + QueryClient + ToastStore -> Main UI assertions.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/locales/admin_communication_notices_and_announcements_en.json';
import hiMessages from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/locales/admin_communication_notices_and_announcements_hi.json';
import AdminCommunicationNoticesAndAnnouncementsMain from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/components/main_view/AdminCommunicationNoticesAndAnnouncementsMain';
import { AdminNavigationLayoutConfirmProvider } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/components/feedback/AdminCommunicationNoticesAndAnnouncementsConfirmProvider';
import { AdminAnnouncementsApi } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/api/admin_communication_notices_and_announcements_api';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/state/useAdminCommunicationNoticesAndAnnouncementsToastStore';
import { useAdminAnnouncementsStore } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/state/useAdminCommunicationNoticesAndAnnouncementsStore';
import { EMPTY_ANNOUNCEMENT_FORM } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/constants/AdminCommunicationNoticesAndAnnouncementsConstants';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_communication/communication_notices_and_announcements/api/admin_communication_notices_and_announcements_api', () => ({
  AdminAnnouncementsApi: {
    fetchAnnouncements: vi.fn(),
    fetchKPIs: vi.fn(),
    createAnnouncement: vi.fn(),
    updateAnnouncement: vi.fn(),
    deleteAnnouncement: vi.fn(),
    togglePin: vi.fn(),
  },
}));

function renderMain(locale: 'en' | 'hi') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>
        <AdminNavigationLayoutConfirmProvider>
          <AdminCommunicationNoticesAndAnnouncementsMain />
        </AdminNavigationLayoutConfirmProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminCommunicationNoticesAndAnnouncementsMain standalone EN/HI, redaction & toast viewport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAdminNavigationLayoutToastStore.setState({ toast: null });
    useAdminAnnouncementsStore.setState({
      search: '',
      statusFilter: 'all',
      priorityFilter: 'all',
      gymFilter: 'all',
      currentPage: 1,
      showModal: false,
      editingAnnouncementId: null,
      form: EMPTY_ANNOUNCEMENT_FORM,
    });
  });
  afterEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });

  it('redacts raw Error messages on fetch failure and renders dismissible toast viewport', async () => {
    vi.mocked(AdminAnnouncementsApi.fetchAnnouncements).mockRejectedValue(new Error('SQL secret stack leak'));
    vi.mocked(AdminAnnouncementsApi.fetchKPIs).mockRejectedValue(new Error('KPI secret leak'));
    renderMain('en');

    await screen.findByText('Failed to load announcements');
    await screen.findByText('Announcement metrics could not be loaded');
    expect(document.body.textContent).not.toContain('SQL secret stack leak');
    expect(document.body.textContent).not.toContain('KPI secret leak');

    act(() => useAdminNavigationLayoutToastStore.getState().showToast('Announcement sent', 'success', 'ann-test-toast'));
    expect(screen.getByTestId('announcements-toast-viewport')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByTestId('announcements-toast-viewport')).toBeNull();
  });

  it('renders Hindi standalone view, preserves 0 KPIs, and shows localized validation errors without raw keys', async () => {
    vi.mocked(AdminAnnouncementsApi.fetchAnnouncements).mockResolvedValue({
      success: true,
      message: 'ok',
      data: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: '11111111-1111-4111-8111-111111111111',
    } as never);
    vi.mocked(AdminAnnouncementsApi.fetchKPIs).mockResolvedValue({
      success: true,
      message: 'ok',
      data: { total: 0, active: 0, scheduled: 0, expired: 0, totalViews: 0, pinned: 0 },
      requestId: '22222222-2222-4222-8222-222222222222',
    } as never);
    renderMain('hi');

    await screen.findByTestId('admin_announcements-adminannouncementskpis-summary');
    expect(screen.getByRole('heading', { level: 1, name: 'घोषणाएँ और सूचनाएँ' })).toBeTruthy();
    expect(screen.getByTestId('admin_announcements-adminannouncementskpis-kpi-1').textContent).toContain('0');
    expect(document.body.textContent).not.toMatch(/announcements\.(admin_|Admin|validation\.)|admin_communication_notices_and_announcements\./);

    fireEvent.click(screen.getByTestId('admin_announcements-admin_announcements-main-click'));
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByTestId('admin_announcements-admin_announcements-modal-submit-2'));
    await screen.findByText('शीर्षक आवश्यक है।');
    expect(screen.getByRole('dialog').textContent).not.toContain('announcements.validation.');
  });
});
