// RESPONSIBILITY: Supplies isolated query, confirm, and i18n providers defaulting to real EN locale messages for business_settings tests.
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import enMessages from '@/app/frontend_manager/manager_dashboard/business_settings/locales/manager_business_settings_en.json';

export interface ManagerBusinessSettingsHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

export function ManagerBusinessSettingsHarness({
  children,
  locale = 'en',
  messages = enMessages,
}: ManagerBusinessSettingsHarnessProps) {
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
