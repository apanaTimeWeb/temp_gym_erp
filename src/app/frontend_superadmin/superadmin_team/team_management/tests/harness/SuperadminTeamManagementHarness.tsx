/** Provider harness for isolated EN/HI component tests in team_management. */
import { useState, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';

import enMessages from '@/app/frontend_superadmin/superadmin_team/team_management/locales/superadmin_team_management_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_team/team_management/locales/superadmin_team_management_hi.json';

interface SuperadminFeatureHarnessProps {
  children: ReactNode;
  queryClient?: QueryClient;
  locale?: 'en' | 'hi';
}

export default function SuperadminTeamManagementHarness({
  children,
  queryClient,
  locale = 'en',
}: SuperadminFeatureHarnessProps) {
  const [defaultQueryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 }, mutations: { retry: false } },
      }),
  );
  const client = queryClient ?? defaultQueryClient;
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
