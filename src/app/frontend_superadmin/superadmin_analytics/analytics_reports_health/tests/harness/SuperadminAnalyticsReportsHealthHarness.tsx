import { useState, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';

import enMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/locales/analytics_reports_health_en.json';

interface HealthHarnessProps {
  children: ReactNode;
  queryClient?: QueryClient;
}

/** Provides next-intl messages and an isolated TanStack QueryClient for component tests. */
export default function SuperadminAnalyticsReportsHealthHarness({
  children,
  queryClient,
}: HealthHarnessProps) {
  const [defaultQueryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, staleTime: 0, gcTime: 0 },
          mutations: { retry: false },
        },
      }),
  );

  return (
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <QueryClientProvider client={queryClient ?? defaultQueryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
