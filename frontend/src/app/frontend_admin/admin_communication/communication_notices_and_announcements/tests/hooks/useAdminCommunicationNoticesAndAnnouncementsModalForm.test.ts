// RESPONSIBILITY: Defines regression tests for useAdminCommunicationNoticesAndAnnouncementsModalForm; verifies edit mode, array toggling, close confirmation, and tenant-scoped branch_options query key.
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useAdminAnnouncementsModalForm } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/hooks/useAdminCommunicationNoticesAndAnnouncementsModalForm';

const setShowModal = vi.fn();
const store = { form: { title: '', body: '', priority: 'NORMAL', audience: 'ALL', gymIds: ['all'], publishedAt: '2026-10-05T09:00', expiresAt: '2026-10-10T09:00', isPinned: false } };

vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: { id: 'u-1', tenantId: 'gym-1' } }) }));
vi.mock('@/app/frontend_admin/admin_communication/communication_notices_and_announcements/api/admin_communication_notices_and_announcements_api', () => ({
  AdminAnnouncementsApi: {
    fetchBranches: vi.fn().mockResolvedValue({ success: true, message: 'ok', requestId: 'r-1', data: [] }),
  },
}));
vi.mock('@/app/frontend_admin/admin_communication/communication_notices_and_announcements/hooks/useAdminCommunicationNoticesAndAnnouncementsLogic', () => ({
  useAdminAnnouncementsLogic: () => ({ showModal: true, setShowModal, editingAnnouncementId: 'a1', saveAnnouncement: vi.fn(), saving: false }),
}));
vi.mock('@/app/frontend_admin/admin_communication/communication_notices_and_announcements/state/useAdminCommunicationNoticesAndAnnouncementsStore', () => ({
  useAdminAnnouncementsStore: () => store,
}));
vi.mock('@/app/frontend_admin/admin_communication/communication_notices_and_announcements/hooks/useAdminCommunicationNoticesAndAnnouncementsUnsavedChangesGuard', () => ({
  useAdminAnnouncementsUnsavedChangesGuard: () => ({ confirmDiscardIfDirty: vi.fn().mockResolvedValue(true) }),
}));

describe('useAdminAnnouncementsModalForm', () => {
  it('detects edit mode, toggles array values, closes after confirmation, and scopes branch_options by tenantId/userId', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      React.createElement(QueryClientProvider, { client }, children);

    const { result } = renderHook(() => useAdminAnnouncementsModalForm(), { wrapper });
    expect(result.current.isEdit).toBe(true);
    expect(result.current.toggleArrayValue(['email'], 'sms')).toEqual(['email', 'sms']);
    expect(result.current.toggleArrayValue(['email', 'sms'], 'email')).toEqual(['sms']);
    await act(async () => result.current.handleClose());
    expect(setShowModal).toHaveBeenCalledWith(false);
    const cachedKeys = client.getQueryCache().getAll().map((q) => q.queryKey);
    expect(cachedKeys).toContainEqual([
      'admin_announcements',
      { tenantId: 'gym-1', userId: 'u-1' },
      'branch_options',
    ]);
  });
});
