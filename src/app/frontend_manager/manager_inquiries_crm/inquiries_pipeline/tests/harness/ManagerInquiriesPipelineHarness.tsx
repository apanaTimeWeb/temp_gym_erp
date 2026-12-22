// RESPONSIBILITY: Supplies isolated query, density, confirm, and i18n providers for inquiries_pipeline tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import { ManagerInfrastructureDataDensityProvider } from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureDataDensityProvider';

import managerInquiriesMessagesEn from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/locales/manager_inquiries_pipeline_en.json';

export interface ManagerInquiriesPipelineHarnessProps {
  children: ReactNode;
  locale?: string;
  messages?: Record<string, unknown>;
}

export function ManagerInquiriesPipelineHarness({
  children,
  locale = 'en',
  messages = managerInquiriesMessagesEn,
}: ManagerInquiriesPipelineHarnessProps) {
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
