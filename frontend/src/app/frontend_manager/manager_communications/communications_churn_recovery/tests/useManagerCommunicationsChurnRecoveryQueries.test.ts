import React from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import enMessages from '@/app/frontend_manager/manager_communications/communications_churn_recovery/locales/manager_communications_campaigns_en.json';
import * as moduleUnderTest from '@/app/frontend_manager/manager_communications/communications_churn_recovery/hooks/useManagerCommunicationsChurnRecoveryQueries';

const { queryConfigs } = vi.hoisted(() => ({ queryConfigs: [] as Array<{ queryKey?: unknown[] }> }));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'tenant-1' } }),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: { queryKey?: unknown[] }) => {
    queryConfigs.push(config);
    return { data: undefined, isPending: false, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() };
  }),
}));

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(NextIntlClientProvider, { locale: 'en', messages: enMessages }, children);

describe('useManagerCommunicationsCampaignsChurnRecoveryQueries co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerCommunicationsCampaignsChurnRecoveryQueries).toBe('function');
  });

  it('scopes query keys with tenantId, branchId, and verified userId', () => {
    queryConfigs.length = 0;
    const { result } = renderHook(() => moduleUnderTest.useManagerCommunicationsCampaignsChurnRecoveryQueries(), { wrapper });
    expect(result.current.scope).toEqual({ tenantId: 'tenant-1', branchId: null, userId: 'mgr-1' });
    expect(queryConfigs[0]?.queryKey).toEqual(['manager_communications', 'churn_recovery', 'tenant-1', 'all', 'mgr-1', 'churn', 'members']);
    expect(queryConfigs[1]?.queryKey).toEqual(['manager_communications', 'churn_recovery', 'tenant-1', 'all', 'mgr-1', 'churn', 'kpis']);
  });
});
