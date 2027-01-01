import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import enMessages from '@/app/frontend_manager/manager_communications/communications_churn_recovery/locales/manager_communications_campaigns_en.json';
import * as moduleUnderTest from '@/app/frontend_manager/manager_communications/communications_churn_recovery/hooks/useManagerCommunicationsChurnRecoveryLogic';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'tenant-1' } }),
}));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn(), refresh: vi.fn() })),
  usePathname: vi.fn(() => '/manager'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function TestQueryWrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(NextIntlClientProvider, { locale: 'en', messages: enMessages }, children),
    );
  };
};

describe('useManagerCommunicationsCampaignsChurnRecoveryLogic co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerCommunicationsCampaignsChurnRecoveryLogic).toBe('function');
  });

  it('initializes with isolated scope, partial error fields, and filter reset handler', () => {
    const { result } = renderHook(
      () => moduleUnderTest.useManagerCommunicationsCampaignsChurnRecoveryLogic(),
      { wrapper: createWrapper() },
    );
    expect(typeof result.current.resetFilters).toBe('function');
    expect(typeof result.current.retryKpis).toBe('function');
    expect(typeof result.current.retryMembers).toBe('function');
    expect(result.current.churnKPIsError).toBe(false);
  });
});
