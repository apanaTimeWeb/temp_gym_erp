import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminNotificationApi } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.api';
import { SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.query_keys';
import { useSuperadminCommunicationNotifications } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotifications';

import type { ReactNode } from 'react';

let mockUser: { id: string; name: string; email: string; role: string; tenantId?: string } | null = {
  id: 'sa-1',
  name: 'Root Admin',
  email: 'root@gymsmart.test',
  role: 'SUPERADMIN',
  tenantId: 'platform',
};

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: mockUser }),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.api',
  () => ({
    superadminNotificationApi: {
      fetchNotifications: vi.fn(),
      markNotificationRead: vi.fn(),
      markAllNotificationsRead: vi.fn(),
    },
  }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotificationsSocketEvent',
  () => ({ useSuperadminCommunicationNotificationsSocketEvent: vi.fn() }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotificationsMutations',
  () => ({
    useSuperadminCommunicationNotificationsMutations: () => ({
      markRead: vi.fn(),
      isMarkingRead: false,
      markAllRead: vi.fn(),
      isMarkingAllRead: false,
    }),
  }),
);

describe('useSuperadminCommunicationNotifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = {
      id: 'sa-1',
      name: 'Root Admin',
      email: 'root@gymsmart.test',
      role: 'SUPERADMIN',
      tenantId: 'platform',
    };
  });

  it('loads notifications under an actor/tenant-scoped query key', async () => {
    vi.mocked(superadminNotificationApi.fetchNotifications).mockResolvedValue({
      success: true,
      message: 'ok',
      data: [],
      requestId: 'test-request-id',
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSuperadminCommunicationNotifications(), { wrapper });
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.isError).toBe(false);
    expect(result.current.notifications).toEqual([]);
    expect(superadminNotificationApi.fetchNotifications).toHaveBeenCalledTimes(1);
    expect(
      client.getQueryState(
        SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS.scoped({
          tenantId: 'platform',
          userId: 'sa-1',
          role: 'SUPERADMIN',
        }),
      )?.status,
    ).toBe('success');
  });

  it('does not leak cached notifications across different actor/tenant scopes via placeholderData', async () => {
    vi.mocked(superadminNotificationApi.fetchNotifications).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: [
        {
          id: 'n-1',
          title: 'Alert 1',
          body: 'Body 1',
          type: 'INFO',
          read: false,
          createdAt: '2026-09-15T08:00:00Z',
        },
      ],
      requestId: 'req-1',
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(() => useSuperadminCommunicationNotifications(), { wrapper });
    await waitFor(() => expect(result.current.notifications).toHaveLength(1));

    let resolveNext: ((val: Awaited<ReturnType<typeof superadminNotificationApi.fetchNotifications>>) => void) | undefined;
    vi.mocked(superadminNotificationApi.fetchNotifications).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveNext = resolve;
        }),
    );

    mockUser = {
      id: 'sa-2',
      name: 'Other Admin',
      email: 'other@gymsmart.test',
      role: 'SUPERADMIN',
      tenantId: 'tenant-b',
    };
    rerender();

    expect(result.current.notifications).toEqual([]);
    expect(result.current.isPending).toBe(true);

    act(() => {
      resolveNext?.({ success: true, message: 'ok', data: [], requestId: 'req-2' });
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });
});
