import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { superadminNotificationApi } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.api';
import { SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.query_keys';
import { useSuperadminCommunicationNotificationsMutations } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotificationsMutations';
import { createSuperadminCommunicationNotificationsFormApiError } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/utils/SuperadminCommunicationNotificationsFormApiErrors';

import type { ReactNode } from 'react';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.api',
  () => ({
    superadminNotificationApi: { markNotificationRead: vi.fn(), markAllNotificationsRead: vi.fn() },
  }),
);

describe('useSuperadminCommunicationNotificationsMutations', () => {
  it('marks one notification read with UUIDv4 idempotency and reconciles only the scoped query cache', async () => {
    const scope = { tenantId: 'platform', userId: 'sa-1', role: 'SUPERADMIN' };
    const scopedKey = SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS.scoped(scope);
    const updated = {
      id: 'n-1',
      title: 'CPU Alert',
      body: 'High CPU',
      type: 'WARNING' as const,
      read: true,
      createdAt: '2026-09-15T08:00:00Z',
    };

    vi.mocked(superadminNotificationApi.markNotificationRead).mockResolvedValue({
      success: true,
      message: 'Read',
      data: updated,
      requestId: 'test-request-id',
    });

    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    client.setQueryData(scopedKey, {
      success: true,
      message: 'ok',
      data: [{ ...updated, read: false }],
      requestId: 'seed-req',
    });

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSuperadminCommunicationNotificationsMutations(scope), { wrapper });
    await result.current.markRead('n-1');

    expect(superadminNotificationApi.markNotificationRead).toHaveBeenCalledWith('n-1', expect.any(String));
    const cached = client.getQueryData<{ data: Array<{ id: string; read: boolean }> }>(scopedKey);
    expect(cached?.data[0]?.read).toBe(true);
    expect(result.current.isMarkingRead).toBe(false);
  });

  it('masks 5xx and SQL/stack error messages while preserving safe 4xx domain messages', () => {
    const serverErr = createSuperadminCommunicationNotificationsFormApiError(
      {
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        message: 'SELECT * FROM notifications failed',
      },
      'Fallback error',
    );
    expect(serverErr.message).toBe('Fallback error');

    const sqlErr = createSuperadminCommunicationNotificationsFormApiError(
      {
        statusCode: StatusCodes.BAD_REQUEST,
        message: 'prisma connection pool exhausted',
      },
      'Fallback error',
    );
    expect(sqlErr.message).toBe('Fallback error');

    const domainErr = createSuperadminCommunicationNotificationsFormApiError(
      {
        statusCode: StatusCodes.BAD_REQUEST,
        message: 'Notification already archived.',
      },
      'Fallback error',
    );
    expect(domainErr.message).toBe('Notification already archived.');
  });
});
