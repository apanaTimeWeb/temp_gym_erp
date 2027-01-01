import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { updateTeamAlertPreferences } from '@/app/frontend_superadmin/superadmin_team/team_management/api/superadmin_team_management.api';
import { SUPERADMIN_TEAM_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_team/team_management/api/superadmin_team_management.query_keys';
import { useSuperadminTeamManagementAlertPreferences } from '@/app/frontend_superadmin/superadmin_team/team_management/hooks/useSuperadminTeamManagementAlertPreferences';

import type { ReactNode } from 'react';

vi.mock('@/app/frontend_superadmin/superadmin_team/team_management/api/superadmin_team_management.api', () => ({
  updateTeamAlertPreferences: vi.fn(),
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'sa_1', tenantId: 'tenant_1' } }),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
  function TestQueryWrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  }
  return { wrapper: TestQueryWrapper, invalidateSpy };
}

beforeEach(() => vi.clearAllMocks());

describe('useSuperadminTeamManagementAlertPreferences', () => {
  const scopedKey = SUPERADMIN_TEAM_QUERY_KEYS.scopedOverview({ tenantId: 'tenant_1', userId: 'sa_1' });

  it('persists preferences through the Team API and invalidates the scoped query key', async () => {
    vi.mocked(updateTeamAlertPreferences).mockResolvedValue({
      success: true,
      message: 'Updated',
      data: null,
      requestId: crypto.randomUUID(),
    });
    const { wrapper, invalidateSpy } = createWrapper();
    const { result } = renderHook(() => useSuperadminTeamManagementAlertPreferences(), { wrapper });
    const preferences = [{ name: 'critical_alerts', enabled: true }];
    await act(async () => {
      await result.current.savePreferences(preferences);
    });
    expect(updateTeamAlertPreferences).toHaveBeenCalledWith(preferences, expect.any(String));
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: scopedKey });
    expect(result.current.isSaving).toBe(false);
  });

  it('reuses a key for an unchanged retry and rotates it when preferences change', async () => {
    vi.mocked(updateTeamAlertPreferences)
      .mockResolvedValueOnce({
        success: false,
        message: 'Temporary failure',
        data: null,
        errorCode: 'CONFLICT',
        statusCode: StatusCodes.CONFLICT,
        requestId: crypto.randomUUID(),
      })
      .mockResolvedValueOnce({
        success: false,
        message: 'Temporary failure',
        data: null,
        errorCode: 'CONFLICT',
        statusCode: StatusCodes.CONFLICT,
        requestId: crypto.randomUUID(),
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'Updated',
        data: null,
        requestId: crypto.randomUUID(),
      });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSuperadminTeamManagementAlertPreferences(), { wrapper });
    const first = [{ name: 'critical_alerts', enabled: true }];
    const changed = [{ name: 'critical_alerts', enabled: false }];

    await act(async () => {
      await expect(result.current.savePreferences(first)).rejects.toThrow('Temporary failure');
    });
    await act(async () => {
      await expect(result.current.savePreferences(changed)).rejects.toThrow('Temporary failure');
    });
    await act(async () => {
      await result.current.savePreferences(changed);
    });

    const calls = vi.mocked(updateTeamAlertPreferences).mock.calls;
    expect(calls[0]?.[1]).not.toBe(calls[1]?.[1]);
    expect(calls[1]?.[1]).toBe(calls[2]?.[1]);
  });

  it('masks raw 500 server messages with the localized fallback error', async () => {
    vi.mocked(updateTeamAlertPreferences).mockResolvedValueOnce({
      success: false,
      message: 'SQLSTATE[42P01] missing table at handler.ts (12:4)',
      data: null,
      errorCode: 'INTERNAL_SERVER_ERROR',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: crypto.randomUUID(),
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSuperadminTeamManagementAlertPreferences(), { wrapper });
    await act(async () => {
      await expect(result.current.savePreferences([{ name: 'critical_alerts', enabled: true }])).rejects.toThrow(
        'ui.save_preferences_failed',
      );
    });
  });
});
