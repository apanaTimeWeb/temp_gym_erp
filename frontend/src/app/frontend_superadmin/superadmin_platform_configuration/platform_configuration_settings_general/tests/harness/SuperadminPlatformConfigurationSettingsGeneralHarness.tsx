/** Provider harness for isolated component tests in settings_general. */
import { useState, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';

import enMessages from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/locales/superadmin_platform_configuration_settings_general_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/locales/superadmin_platform_configuration_settings_general_hi.json';

interface SuperadminFeatureHarnessProps {
  children: ReactNode;
  queryClient?: QueryClient;
  locale?: 'en' | 'hi';
}

export default function SuperadminPlatformConfigurationSettingsGeneralHarness({
  children,
  queryClient,
  locale = 'en',
}: SuperadminFeatureHarnessProps) {
  const [defaultQueryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 }, mutations: { retry: false } } }));
  const client = queryClient ?? defaultQueryClient;
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
