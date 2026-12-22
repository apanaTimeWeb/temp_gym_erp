// RESPONSIBILITY: Supplies isolated query, density, confirm, and i18n providers for support_tickets tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import { ManagerInfrastructureDataDensityProvider } from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureDataDensityProvider';

import managerSupportTicketsMessagesEn from '@/app/frontend_manager/manager_help_support/support_tickets/locales/manager_support_tickets_en.json';

export interface ManagerSupportTicketsHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

export function ManagerSupportTicketsHarness({
  children,
  locale = 'en',
  messages = managerSupportTicketsMessagesEn,
}: ManagerSupportTicketsHarnessProps) {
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
