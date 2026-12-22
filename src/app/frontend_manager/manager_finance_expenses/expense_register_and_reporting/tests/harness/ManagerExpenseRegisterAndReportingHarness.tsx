// RESPONSIBILITY: Supplies isolated query, confirm, and i18n providers defaulting to real EN locale messages for expense_register_and_reporting tests.
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerInfrastructureDataDensityProvider } from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureDataDensityProvider';
import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import enMessages from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/locales/manager_expense_register_and_reporting_en.json';

export interface ManagerExpenseRegisterAndReportingHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

export function ManagerExpenseRegisterAndReportingHarness({
  children,
  locale = 'en',
  messages = enMessages,
}: ManagerExpenseRegisterAndReportingHarnessProps) {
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
        <ManagerInfrastructureDataDensityProvider>
          <ManagerConfirmProvider>{children}</ManagerConfirmProvider>
        </ManagerInfrastructureDataDensityProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
