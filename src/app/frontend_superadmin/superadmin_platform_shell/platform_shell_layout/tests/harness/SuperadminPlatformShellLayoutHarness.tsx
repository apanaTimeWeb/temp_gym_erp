/** Provider harness for isolated component and route tests in this autonomous leaf. */
import { useState, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import { SuperadminPlatformShellLayoutThemeProvider } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/components/SuperadminPlatformShellLayoutThemeProvider';
import enMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_hi.json';

interface SuperadminPlatformShellLayoutHarnessProps {
  children: ReactNode;
  queryClient?: QueryClient;
  locale?: 'en' | 'hi';
}

export default function SuperadminPlatformShellLayoutHarness({
  children,
  queryClient,
  locale = 'en',
}: SuperadminPlatformShellLayoutHarnessProps) {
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
      <QueryClientProvider client={client}>
        <SuperadminPlatformShellLayoutThemeProvider>
          <ConfirmProvider>{children}</ConfirmProvider>
        </SuperadminPlatformShellLayoutThemeProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
}
