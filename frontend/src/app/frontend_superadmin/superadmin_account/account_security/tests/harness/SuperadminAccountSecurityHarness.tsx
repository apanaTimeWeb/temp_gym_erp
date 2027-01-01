/** Provider harness for isolated EN/HI component tests in account_security. */
import { useState, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';

import enMessages from '@/app/frontend_superadmin/superadmin_account/account_security/locales/account_security_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_account/account_security/locales/account_security_hi.json';

interface SuperadminAccountSecurityHarnessProps {
  children: ReactNode;
  queryClient?: QueryClient;
  locale?: 'en' | 'hi';
}

export default function SuperadminAccountSecurityHarness({
  children,
  queryClient,
  locale = 'en',
}: SuperadminAccountSecurityHarnessProps) {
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
