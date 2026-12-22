import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import * as moduleUnderTest from '@/app/frontend_manager/manager_dashboard/business_settings/hooks/useManagerBusinessSettingsForm';
import enMessages from '@/app/frontend_manager/manager_dashboard/business_settings/locales/manager_business_settings_en.json';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'u1', tenantId: 't1', branchId: 'b1' },
  }),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function TestQueryWrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(
        NextIntlClientProvider,
        { locale: 'en', messages: enMessages },
        React.createElement(ManagerConfirmProvider, null, children),
      ),
    );
  };
};

describe('useManagerBusinessSettingsForm co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerBusinessSettingsForm).toBe('function');
  });

  it('can initialize its public hook contract without executing a real backend request', () => {
    const hook = moduleUnderTest.useManagerBusinessSettingsForm as (...args: never[]) => unknown;
    const { result } = renderHook(() => hook(), { wrapper: createWrapper() });
    expect(result.current).toBeDefined();
  });
});
