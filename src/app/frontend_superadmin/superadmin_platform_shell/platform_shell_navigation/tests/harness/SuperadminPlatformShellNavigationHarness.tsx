/** Provider harness for isolated component and route tests in this autonomous leaf. */
import { useState, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';

import enMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/locales/superadmin_platform_shell_navigation_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/locales/superadmin_platform_shell_navigation_hi.json';

interface SuperadminPlatformShellNavigationHarnessProps {
  children: ReactNode;
  queryClient?: QueryClient;
  locale?: 'en' | 'hi';
}

export default function SuperadminPlatformShellNavigationHarness({
  children,
  queryClient,
  locale = 'en',
}: SuperadminPlatformShellNavigationHarnessProps) {
  const [defaultQueryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  }));
  const client = queryClient ?? defaultQueryClient;
  const messages = locale === 'hi' ? hiMessages : enMessages;

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
