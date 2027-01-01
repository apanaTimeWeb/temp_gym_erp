// RESPONSIBILITY: Supplies isolated query, confirm, and i18n providers for grievance_resolution tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import managerGrievanceMessagesEn from '@/app/frontend_manager/manager_grievances/grievance_resolution/locales/manager_grievance_resolution_en.json';

export interface ManagerGrievanceResolutionHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

export function ManagerGrievanceResolutionHarness({
  children,
  locale = 'en',
  messages = managerGrievanceMessagesEn,
}: ManagerGrievanceResolutionHarnessProps) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  }));
  return (
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <ManagerConfirmProvider>{children}</ManagerConfirmProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
