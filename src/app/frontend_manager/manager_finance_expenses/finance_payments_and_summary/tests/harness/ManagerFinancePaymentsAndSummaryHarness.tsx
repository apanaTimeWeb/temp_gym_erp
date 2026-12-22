// RESPONSIBILITY: Supplies isolated query, density, confirm, and i18n providers for finance_payments_and_summary tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import { ManagerInfrastructureDataDensityProvider } from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureDataDensityProvider';

import managerFinanceMessagesEn from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/locales/manager_finance_payments_and_summary_en.json';

export interface ManagerFinancePaymentsAndSummaryHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

export function ManagerFinancePaymentsAndSummaryHarness({
  children,
  locale = 'en',
  messages = managerFinanceMessagesEn,
}: ManagerFinancePaymentsAndSummaryHarnessProps) {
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
