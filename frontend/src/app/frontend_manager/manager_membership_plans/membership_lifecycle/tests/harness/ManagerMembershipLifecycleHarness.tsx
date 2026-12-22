// RESPONSIBILITY: Supplies isolated query, confirmation, and i18n providers for membership_lifecycle tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import defaultMessages from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/locales/manager_membership_lifecycle_en.json';

export interface ManagerMembershipLifecycleHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

/** Wraps isolated membership_lifecycle tests with QueryClient, NextIntlClientProvider, and ManagerConfirmProvider. */
export function ManagerMembershipLifecycleHarness({
  children,
  locale = 'en',
  messages = defaultMessages,
}: ManagerMembershipLifecycleHarnessProps) {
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
