// RESPONSIBILITY: Supplies isolated query, i18n, and confirm providers for communications_automations tests (zero cross-module imports).
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import enMessages from '@/app/frontend_manager/manager_communications/communications_automations/locales/manager_communications_campaigns_en.json';
import hiMessages from '@/app/frontend_manager/manager_communications/communications_automations/locales/manager_communications_campaigns_hi.json';

export interface ManagerCommunicationsCampaignsHarnessProps {
  children: ReactNode;
  locale?: 'en' | 'hi';
  messages?: Record<string, unknown>;
}

export function ManagerCommunicationsCampaignsHarness({
  children,
  locale = 'en',
  messages,
}: ManagerCommunicationsCampaignsHarnessProps) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false },
          mutations: { retry: false },
        },
      }),
  );
  const resolvedMessages = messages ?? (locale === 'hi' ? hiMessages : enMessages);

  return (
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale={locale} messages={resolvedMessages}>
        <ManagerConfirmProvider>{children}</ManagerConfirmProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
