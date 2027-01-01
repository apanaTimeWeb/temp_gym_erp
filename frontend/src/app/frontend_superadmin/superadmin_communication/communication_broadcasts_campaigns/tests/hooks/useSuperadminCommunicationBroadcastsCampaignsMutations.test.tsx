vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'sa-1', name: 'Root', email: 'r@t.com', role: 'SUPERADMIN', tenantId: 'platform' } }),
}));
import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSuperadminCommunicationBroadcastsCampaignsMutations } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/hooks/useSuperadminCommunicationBroadcastsCampaignsMutations';

import type { BroadcastFormData, SuperadminCommunicationBroadcastsTenant } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns.types';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

const mocks = vi.hoisted(() => ({ createBroadcast: vi.fn(), updateBroadcast: vi.fn(), deleteBroadcast: vi.fn(), fetchBroadcasts: vi.fn(), fetchTenants: vi.fn(), fetchRecipientCount: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.api', () => ({ broadcastsApi: mocks }));

const gyms: SuperadminCommunicationBroadcastsTenant[] = [
  { id: 'gym-1', name: 'Gym One', ownerName: 'Owner One', phone: '900000001' },
  { id: 'gym-2', name: 'Gym Two', ownerName: 'Owner Two', phone: '900000002' },
];
const form = { reset: vi.fn(), setError: vi.fn() } as unknown as UseFormReturn<BroadcastFormData>;
const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client: new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }) }, children);

beforeEach(() => { vi.clearAllMocks(); });

describe('useSuperadminCommunicationBroadcastsCampaignsMutations all-gyms recipient resolution', () => {
  it('expands an empty targetGymIds sentinel to every available gym exactly once', async () => {
    mocks.createBroadcast.mockResolvedValue({ success: true, message: 'Created', data: { id: 'broadcast-1', title: 'All gyms', content: 'Notice', status: 'SENT', targetGymIds: [], scheduledDate: null, totalRecipients: 2, deliveredCount: 0, failedCount: 0 } });
    const setQueueRecipients = vi.fn(); const setQueueBroadcastId = vi.fn(); const setQueueTitle = vi.fn(); const setQueueModalOpen = vi.fn(); const setIsModalOpen = vi.fn();
    const { result } = renderHook(() => useSuperadminCommunicationBroadcastsCampaignsMutations({ setIsModalOpen, setEditingId: vi.fn(), form, gyms, setQueueRecipients, setQueueBroadcastId, setQueueTitle, setQueueModalOpen }), { wrapper });
    await act(async () => { await result.current.createMutation.mutateAsync({ data: { title: 'All gyms', content: 'Notice', targetGymIds: [], status: 'SENT', scheduledDate: null } as BroadcastFormData, idempotencyKey: 'intent-1' }); });
    await waitFor(() => expect(setQueueRecipients).toHaveBeenCalledTimes(1));
    expect(setQueueRecipients).toHaveBeenCalledWith([
      { id: 'gym-1', name: 'Gym One', phone: '900000001' },
      { id: 'gym-2', name: 'Gym Two', phone: '900000002' },
    ]);
    expect(new Set(setQueueRecipients.mock.calls[0]![0].map((recipient: { id: string }) => recipient.id)).size).toBe(2);
    expect(setQueueBroadcastId).toHaveBeenCalledWith('broadcast-1');
    expect(setQueueTitle).toHaveBeenCalledWith('All gyms');
    expect(setQueueModalOpen).toHaveBeenCalledWith(true);
  });

  it('does not claim queue completion if the authoritative gym list is empty', async () => {
    mocks.createBroadcast.mockResolvedValue({ success: true, message: 'Created', data: { id: 'broadcast-empty', title: 'No eligible gyms', content: 'Notice', status: 'SENT', targetGymIds: [], scheduledDate: null, totalRecipients: 0, deliveredCount: 0, failedCount: 0 } });
    const setQueueRecipients = vi.fn(); const setQueueModalOpen = vi.fn();
    const { result } = renderHook(() => useSuperadminCommunicationBroadcastsCampaignsMutations({ setIsModalOpen: vi.fn(), setEditingId: vi.fn(), form, gyms: [], setQueueRecipients, setQueueBroadcastId: vi.fn(), setQueueTitle: vi.fn(), setQueueModalOpen }), { wrapper });
    await act(async () => { await result.current.createMutation.mutateAsync({ data: { title: 'No eligible gyms', content: 'Notice', targetGymIds: [], status: 'SENT', scheduledDate: null } as BroadcastFormData, idempotencyKey: 'intent-empty' }); });
    expect(setQueueRecipients).toHaveBeenCalledWith([]);
    expect(setQueueModalOpen).toHaveBeenCalledWith(true);
  });

  it('opens the queue modal after persisting as DRAFT when openQueueOnSuccess is true', async () => {
    mocks.createBroadcast.mockResolvedValue({ success: true, message: 'Created', data: { id: 'broadcast-draft', title: 'Draft queue', content: 'Notice', status: 'DRAFT', targetGymIds: ['gym-1'], scheduledDate: null, totalRecipients: 1, deliveredCount: 0, failedCount: 0 } });
    const setQueueRecipients = vi.fn();
    const setQueueBroadcastId = vi.fn();
    const setQueueModalOpen = vi.fn();
    const { result } = renderHook(() => useSuperadminCommunicationBroadcastsCampaignsMutations({ setIsModalOpen: vi.fn(), setEditingId: vi.fn(), form, gyms, setQueueRecipients, setQueueBroadcastId, setQueueTitle: vi.fn(), setQueueModalOpen }), { wrapper });
    await act(async () => { await result.current.createMutation.mutateAsync({ data: { title: 'Draft queue', content: 'Notice', targetGymIds: ['gym-1'], status: 'DRAFT', scheduledDate: null } as BroadcastFormData, idempotencyKey: 'intent-draft-queue', openQueueOnSuccess: true }); });
    expect(setQueueBroadcastId).toHaveBeenCalledWith('broadcast-draft');
    expect(setQueueRecipients).toHaveBeenCalledWith([{ id: 'gym-1', name: 'Gym One', phone: '900000001' }]);
    expect(setQueueModalOpen).toHaveBeenCalledWith(true);
  });

  it('does not reopen the queue modal when openQueueOnSuccess is explicitly false for an already-SENT edit', async () => {
    mocks.updateBroadcast.mockResolvedValue({ success: true, message: 'Updated', data: { id: 'broadcast-sent', title: 'Sent update', content: 'Fixed typo', status: 'SENT', targetGymIds: ['gym-1'], scheduledDate: null, totalRecipients: 1, deliveredCount: 1, failedCount: 0 } });
    const setQueueModalOpen = vi.fn();
    const { result } = renderHook(() => useSuperadminCommunicationBroadcastsCampaignsMutations({ setIsModalOpen: vi.fn(), setEditingId: vi.fn(), form, gyms, setQueueRecipients: vi.fn(), setQueueBroadcastId: vi.fn(), setQueueTitle: vi.fn(), setQueueModalOpen }), { wrapper });
    await act(async () => { await result.current.updateMutation.mutateAsync({ id: 'broadcast-sent', data: { title: 'Sent update', status: 'SENT' } as Partial<BroadcastFormData>, idempotencyKey: 'intent-sent-edit', openQueueOnSuccess: false }); });
    expect(setQueueModalOpen).not.toHaveBeenCalled();
  });
});
