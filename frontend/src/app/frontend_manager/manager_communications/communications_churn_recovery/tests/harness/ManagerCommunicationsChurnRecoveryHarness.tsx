// RESPONSIBILITY: Supplies isolated query, i18n, density, and confirm providers for communications_churn_recovery tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerInfrastructureDataDensityProvider } from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureDataDensityProvider';
import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import enMessages from '@/app/frontend_manager/manager_communications/communications_churn_recovery/locales/manager_communications_campaigns_en.json';

export interface ManagerCommunicationsCampaignsHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

export function ManagerCommunicationsCampaignsHarness({
  children,
  locale = 'en',
  messages = enMessages,
}: ManagerCommunicationsCampaignsHarnessProps) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  }));

  return (
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <ManagerInfrastructureDataDensityProvider>
          <ManagerConfirmProvider>{children}</ManagerConfirmProvider>
        </ManagerInfrastructureDataDensityProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
