// RESPONSIBILITY: Supplies isolated query, confirm, and i18n providers defaulting to real EN locale messages for profile_and_security tests.
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import profileEnglishMessages from '@/app/frontend_manager/manager_dashboard/profile_and_security/locales/manager_profile_and_security_en.json';
import { resetManagerProfileAndSecurityMockState } from '@/app/frontend_manager/manager_dashboard/profile_and_security/mocks/handlers/ManagerProfileAndSecurityMockHandlers';

export interface ManagerProfileAndSecurityHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

export function ManagerProfileAndSecurityHarness({
  children,
  locale = 'en',
  messages = profileEnglishMessages,
}: ManagerProfileAndSecurityHarnessProps) {
  const [client] = useState(() => {
    resetManagerProfileAndSecurityMockState();
    return new QueryClient({
      defaultOptions: {
        queries: { retry: false, refetchOnWindowFocus: false },
        mutations: { retry: false },
      },
    });
  });
  return (
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <ManagerConfirmProvider>{children}</ManagerConfirmProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
