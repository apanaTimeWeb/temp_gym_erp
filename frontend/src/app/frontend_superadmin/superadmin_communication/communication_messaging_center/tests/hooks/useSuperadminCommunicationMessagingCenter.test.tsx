// RESPONSIBILITY: Tests useSuperadminCommunicationMessagingCenter query scoping, URL normalization, and sanitized failures.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminMessagingApi } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center.api';
import { SUPERADMIN_COMMUNICATION_MESSAGING_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center.query_keys';
import { useSuperadminCommunicationMessagingCenter } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/hooks/useSuperadminCommunicationMessagingCenter';
import { resetSuperadminCommunicationMessagingMockState } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/mocks/handlers/SuperadminCommunicationMessagingCenterMockHandlers';

import type { ReactNode } from 'react';

const mockedUseUrlState = vi.hoisted(() => ({
  getParam: vi.fn((key: string, defaultValue = '') => (key === 'search' ? 'iron' : defaultValue)),
  setParams: vi.fn(),
}));
let mockUser: { id: string; name: string; email: string; role: string; tenantId?: string } | null = {
  id: 'sa-1',
  name: 'Root Admin',
  email: 'root@gymsmart.test',
  role: 'SUPERADMIN',
  tenantId: 'platform',
};

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: mockUser }),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/hooks/useSuperadminCommunicationMessagingCenterUrlState',
  () => ({ useSuperadminCommunicationMessagingCenterUrlState: () => mockedUseUrlState }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/hooks/useSuperadminCommunicationMessagingCenterDebouncedValue',
  () => ({ useSuperadminCommunicationMessagingCenterDebouncedValue: (value: string) => value }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center.api',
  () => ({
    superadminMessagingApi: {
      fetchMessages: vi.fn(async () => ({
        success: true,
        message: 'ok',
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        requestId: 'test-request-id',
      })),
      fetchTenants: vi.fn(async () => ({
        success: true,
        message: 'ok',
        data: [],
        requestId: 'test-request-id',
      })),
      sendMessage: vi.fn(),
    },
  }),
);

function createWrapper(client?: QueryClient) {
  const qc = client ?? new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockUser = {
    id: 'sa-1',
    name: 'Root Admin',
    email: 'root@gymsmart.test',
    role: 'SUPERADMIN',
    tenantId: 'platform',
  };
  mockedUseUrlState.getParam.mockImplementation((key: string, defaultValue = '') =>
    key === 'search' ? 'iron' : defaultValue,
  );
  resetSuperadminCommunicationMessagingMockState();
});

describe('useSuperadminCommunicationMessagingCenter', () => {
  it('passes URL-backed search/filter parameters under scoped query keys', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useSuperadminCommunicationMessagingCenter(), {
      wrapper: createWrapper(client),
    });
    await waitFor(() => expect(result.current.messagesIsPending).toBe(false));
    const expectedParams = { search: 'iron', page: '1', limit: '10' };
    expect(vi.mocked(superadminMessagingApi.fetchMessages)).toHaveBeenCalledWith(
      expect.objectContaining(expectedParams),
    );
    expect(
      client.getQueryState(
        SUPERADMIN_COMMUNICATION_MESSAGING_QUERY_KEYS.scopedMessagesList(
          { tenantId: 'platform', userId: 'sa-1', role: 'SUPERADMIN' },
          expectedParams,
        ),
      )?.status,
    ).toBe('success');
  });

  it('does not leak cached messages across different actor/tenant scopes via placeholderData', async () => {
    vi.mocked(superadminMessagingApi.fetchMessages).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: [
        {
          id: 'm-1',
          tenantId: 't-1',
          tenantName: 'Iron Gym',
          recipient: 'owner@iron.test',
          channel: 'EMAIL',
          subject: 'Welcome',
          body: 'Body',
          status: 'SENT',
          sentAt: '2026-09-15T08:00:00Z',
        },
      ],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-1',
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, rerender } = renderHook(() => useSuperadminCommunicationMessagingCenter(), {
      wrapper: createWrapper(client),
    });
    await waitFor(() => expect(result.current.messages).toHaveLength(1));

    let resolveNext: ((val: Awaited<ReturnType<typeof superadminMessagingApi.fetchMessages>>) => void) | undefined;
    vi.mocked(superadminMessagingApi.fetchMessages).mockImplementationOnce(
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

    expect(result.current.messages).toEqual([]);
    expect(result.current.messagesIsPending).toBe(true);

    act(() => {
      resolveNext?.({
        success: true,
        message: 'ok',
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        requestId: 'req-2',
      });
    });
    await waitFor(() => expect(result.current.messagesIsPending).toBe(false));
  });

  it('masks 5xx/SQL ApiFailure messages as a safe message query error', async () => {
    vi.mocked(superadminMessagingApi.fetchMessages).mockResolvedValue({
      success: false,
      message: 'SELECT * FROM messages failed in prisma',
      data: null,
      errorCode: 'TEST_FAILURE',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: 'test-request-id',
    });
    const { result } = renderHook(() => useSuperadminCommunicationMessagingCenter(), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.messagesIsError).toBe(true));
    expect(result.current.messages).toEqual([]);
    expect((result.current.messagesError as Error)?.message).toBe('ui.messaging_could_not_be_loaded_6e1b20a');
  });

  it('updates search atomically with page reset instead of two competing URL writes', () => {
    const { result } = renderHook(() => useSuperadminCommunicationMessagingCenter(), {
      wrapper: createWrapper(),
    });
    result.current.setSearch('fit');
    expect(mockedUseUrlState.setParams).toHaveBeenCalledWith({ search: 'fit', page: '1' });
  });

  it('normalizes invalid URL-backed tab, channel, and pagination values locally', () => {
    mockedUseUrlState.getParam.mockImplementation((key: string, defaultValue = '') => {
      if (key === 'tab') return 'retired-tab';
      if (key === 'channel') return 'UNKNOWN_CHANNEL';
      if (key === 'page') return 'Infinity';
      return key === 'search' ? 'iron' : defaultValue;
    });
    const { result } = renderHook(() => useSuperadminCommunicationMessagingCenter(), {
      wrapper: createWrapper(),
    });
    expect(result.current.tab).toBe('messages');
    expect(result.current.channelFilter).toBe('ALL');
    expect(result.current.currentPage).toBe(1);
  });
});
