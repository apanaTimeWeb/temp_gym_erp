// RESPONSIBILITY: Supplies isolated query, confirmation, and i18n providers for referrals_rewards tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import defaultMessages from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/locales/manager_referrals_rewards_en.json';

export interface ManagerReferralsRewardsHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

/** Wraps isolated referrals_rewards tests with QueryClient, NextIntlClientProvider, and ManagerConfirmProvider. */
export function ManagerReferralsRewardsHarness({
  children,
  locale = 'en',
  messages = defaultMessages,
}: ManagerReferralsRewardsHarnessProps) {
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
