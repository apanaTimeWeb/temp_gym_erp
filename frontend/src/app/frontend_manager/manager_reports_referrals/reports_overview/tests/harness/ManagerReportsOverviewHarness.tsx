// RESPONSIBILITY: Supplies isolated query and i18n providers for reports_overview tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import enMessages from '@/app/frontend_manager/manager_reports_referrals/reports_overview/locales/manager_reports_overview_en.json';

export interface ManagerReportsOverviewHarnessProps {
  readonly children: ReactNode;
  readonly locale?: string;
  readonly messages?: Record<string, unknown>;
}

export function ManagerReportsOverviewHarness({
  children,
  locale = 'en',
  messages = enMessages,
}: ManagerReportsOverviewHarnessProps) {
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
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
