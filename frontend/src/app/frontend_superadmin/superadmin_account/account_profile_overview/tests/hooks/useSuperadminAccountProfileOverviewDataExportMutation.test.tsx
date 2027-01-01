import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { toast } from '@/lib/toast';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { superadminProfileDataExportApi } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview_data_export.api';
import { useSuperadminAccountProfileOverviewDataExportMutation } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewDataExportMutation';
import { SuperadminAccountProfileOverviewApiResponseSchema } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/schemas/superadmin_account_profile_overview_api_response.schema';

import type { ReactNode } from 'react';

const socketMocks = vi.hoisted(() => ({
  event: undefined as string | undefined,
  handler: undefined as ((payload: unknown) => void) | undefined,
}));

vi.mock('@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview_data_export.api', () => ({
  superadminProfileDataExportApi: { requestFullDataExport: vi.fn() },
}));
vi.mock('@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewSocketEvent', () => ({
  useSuperadminAccountProfileOverviewSocketEvent: (event: string, cb: (payload: unknown) => void) => {
    socketMocks.event = event;
    socketMocks.handler = cb;
  },
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'sa_1', tenantId: 'tenant_1' } }),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe('useSuperadminAccountProfileOverviewDataExportMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    socketMocks.handler = undefined;
  });

  it('starts an export, reuses idempotency key on retry, and updates completion on socket event', async () => {
    vi.mocked(superadminProfileDataExportApi.requestFullDataExport)
      .mockResolvedValueOnce({
        success: false,
        message: 'Export already queued',
        data: null,
        errorCode: 'EXPORT_IN_PROGRESS',
        statusCode: StatusCodes.CONFLICT,
        requestId: 'req-409',
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'Started',
        data: null,
        requestId: 'req-1',
      });

    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSuperadminAccountProfileOverviewDataExportMutation(), { wrapper });

    await act(async () => {
      await result.current.requestExport();
    });
    expect(toast.error).toHaveBeenCalledWith('Export already queued', { id: 'superadmin-profile-data-export-error' });

    await act(async () => {
      await result.current.requestExport();
    });

    const firstKey = vi.mocked(superadminProfileDataExportApi.requestFullDataExport).mock.calls[0]?.[0];
    const secondKey = vi.mocked(superadminProfileDataExportApi.requestFullDataExport).mock.calls[1]?.[0];
    expect(firstKey).toBeTruthy();
    expect(secondKey).toBe(firstKey);
    await waitFor(() => expect(result.current.completionState).toBe('started'));

    expect(socketMocks.event).toBe('EXPORT.DATA.COMPLETED');
    act(() => {
      socketMocks.handler?.({});
    });
    expect(result.current.completionState).toBe('completed');
    expect(toast.success).toHaveBeenCalledWith('ui.export_completed_success', { id: 'superadmin-profile-data-export-completed' });
  });

  it('masks raw 500 server messages with the localized fallback toast', async () => {
    vi.mocked(superadminProfileDataExportApi.requestFullDataExport).mockResolvedValueOnce({
      success: false,
      message: 'ECONNREFUSED redis:6379',
      data: null,
      errorCode: 'INTERNAL_SERVER_ERROR',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: 'req-500',
    });

    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSuperadminAccountProfileOverviewDataExportMutation(), { wrapper });

    await act(async () => {
      await result.current.requestExport();
    });
    expect(toast.error).toHaveBeenCalledWith('errors.unexpected', { id: 'superadmin-profile-data-export-error' });
    expect(toast.error).not.toHaveBeenCalledWith(expect.stringContaining('ECONNREFUSED'), expect.anything());
  });
});

describe('Account Profile API response envelope', () => {
  const schema = SuperadminAccountProfileOverviewApiResponseSchema(z.null());
  it('accepts success with nullable data and failure without data', () => {
    expect(schema.safeParse({ success: true, message: 'started', data: null, requestId: 'req-1' }).success).toBe(true);
    expect(schema.safeParse({ success: false, message: 'unavailable', data: null, errorCode: 'UNAVAILABLE', statusCode: StatusCodes.SERVICE_UNAVAILABLE, requestId: 'req-2' }).success).toBe(true);
  });
  it('rejects invalid success and failure data combinations', () => {
    expect(schema.safeParse({ success: true, message: 'missing data' }).success).toBe(false);
    expect(schema.safeParse({ success: false, message: 'failure', data: { unexpected: true } }).success).toBe(false);
  });
});
