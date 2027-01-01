// RESPONSIBILITY: Supplies isolated query, confirmation, and i18n providers for maintenance_requests tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import enMessages from '@/app/frontend_manager/manager_maintenance/maintenance_requests/locales/manager_maintenance_requests_en.json';

export interface ManagerMaintenanceRequestsHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

/**
 * @description Wraps isolated maintenance_requests tests with QueryClient, NextIntlClientProvider, and ManagerConfirmProvider.
 * @dependencies Uses module-owned EN messages by default; callers can override `locale` and `messages`.
 * @edge-case Disables query/mutation retries for deterministic test assertions.
 */
export function ManagerMaintenanceRequestsHarness({
  children,
  locale = 'en',
  messages = enMessages,
}: ManagerMaintenanceRequestsHarnessProps) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false },
          mutations: { retry: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <ManagerConfirmProvider>{children}</ManagerConfirmProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
