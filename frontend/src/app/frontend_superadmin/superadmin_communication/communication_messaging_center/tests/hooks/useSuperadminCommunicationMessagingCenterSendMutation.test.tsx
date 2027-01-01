import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { superadminMessagingApi } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center.api';
import { SUPERADMIN_COMMUNICATION_MESSAGING_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center.query_keys';
import { useSuperadminCommunicationMessagingCenterSendMutation } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/hooks/useSuperadminCommunicationMessagingCenterSendMutation';

import type { ReactNode } from 'react';

vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center.api',
  () => ({ superadminMessagingApi: { sendMessage: vi.fn() } }),
);
const mockedSend = vi.mocked(superadminMessagingApi.sendMessage);

describe('useSuperadminCommunicationMessagingCenterSendMutation', () => {
  it('forwards the validated payload through the API and invalidates only the scoped messages query on success', async () => {
    const scope = { tenantId: 'platform', userId: 'sa-1', role: 'SUPERADMIN' };
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
    mockedSend.mockResolvedValue({
      success: true,
      message: 'Sent',
      data: {
        id: 'message-1',
        tenantId: 'tenant-1',
        tenantName: 'Iron Forge',
        recipient: 'owner@ironforge.test',
        channel: 'EMAIL',
        subject: 'Hello Subject',
        body: 'Hello',
        status: 'SENT',
        sentAt: '2026-09-15T08:00:00Z',
      },
      requestId: 'test-request-id',
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSuperadminCommunicationMessagingCenterSendMutation(scope), { wrapper });

    await result.current.mutateAsync({
      tenantId: 'tenant-1',
      tenantName: 'Iron Forge',
      recipient: 'owner@ironforge.test',
      channel: 'EMAIL',
      subject: 'Hello Subject',
      body: 'Hello',
    });
    expect(mockedSend).toHaveBeenCalledWith(
      expect.objectContaining({ tenantId: 'tenant-1', body: 'Hello' }),
      expect.any(String),
    );
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_COMMUNICATION_MESSAGING_QUERY_KEYS.scopedMessages(scope),
    });
  });
});
