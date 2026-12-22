// RESPONSIBILITY: Supplies isolated query, i18n, and density providers for sales_overview tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerInfrastructureDataDensityProvider } from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureDataDensityProvider';
import enMessages from '@/app/frontend_manager/manager_sales_billing/sales_overview/locales/manager_sales_overview_en.json';

export interface ManagerSalesOverviewHarnessProps {
  readonly children: ReactNode;
  readonly locale?: string;
  readonly messages?: Record<string, unknown>;
}

export function ManagerSalesOverviewHarness({
  children,
  locale = 'en',
  messages = enMessages,
}: ManagerSalesOverviewHarnessProps) {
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
        <ManagerInfrastructureDataDensityProvider>{children}</ManagerInfrastructureDataDensityProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
