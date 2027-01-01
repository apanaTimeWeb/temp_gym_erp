import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.api';
import { useManagerCommunicationsCampaignsMutations } from '@/app/frontend_manager/manager_communications/communications_automations/hooks/useManagerCommunicationsAutomationsMutations';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'tenant-1', role: 'MANAGER' } }),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return function QueryWrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('useManagerCommunicationsCampaignsMutations', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('reuses the same UUIDv4 Idempotency-Key when retrying an identical intent', async () => {
    const capturedKeys: string[] = [];
    vi.spyOn(ManagerCommunicationsCampaignsApi, 'updateAutomation').mockImplementation(async (id, payload, key) => {
      capturedKeys.push(key);
      if (capturedKeys.length === 1) {
        return {
          success: false,
          message: 'Temporary error',
          data: null,
          errorCode: 'ERR_TEMP',
          statusCode: StatusCodes.SERVICE_UNAVAILABLE,
          requestId: crypto.randomUUID(),
        };
      }
      return {
        success: true,
        message: 'Updated',
        data: {
          id,
          type: 'birthday',
          title: 'Birthday Wishes',
          description: 'Auto',
          enabled: Boolean(payload.enabled),
          channel: 'whatsapp',
          messageTemplate: 'Hi {name}',
          sendTime: '09:00',
        },
        requestId: crypto.randomUUID(),
      };
    });

    const { result } = renderHook(() => useManagerCommunicationsCampaignsMutations(), { wrapper: createWrapper() });

    let first = true;
    await act(async () => {
      first = await result.current.updateAutomation('auto-1', { enabled: false });
    });
    let second = false;
    await act(async () => {
      second = await result.current.updateAutomation('auto-1', { enabled: false });
    });

    expect(first).toBe(false);
    expect(second).toBe(true);
    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0]).toMatch(UUID_V4_PATTERN);
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
  });
});
