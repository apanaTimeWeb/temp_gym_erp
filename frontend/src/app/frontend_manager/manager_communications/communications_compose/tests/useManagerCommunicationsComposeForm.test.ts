import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import React from 'react';

import enMessages from '@/app/frontend_manager/manager_communications/communications_compose/locales/manager_communications_campaigns_en.json';
import * as moduleUnderTest from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeForm';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'tenant-1' } }),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function TestQueryWrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(NextIntlClientProvider, { locale: 'en', messages: enMessages }, children),
    );
  };
};

describe('useManagerCommunicationsCampaignsForm co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerCommunicationsCampaignsForm).toBe('function');
  });

  it('can initialize its public hook contract without executing a real backend request', () => {
    const { result } = renderHook(() => moduleUnderTest.useManagerCommunicationsCampaignsForm(), { wrapper: createWrapper() });
    expect(result.current).toBeDefined();
    expect(result.current.form).toBeDefined();
  });
});
