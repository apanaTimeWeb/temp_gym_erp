/** Provider harness for isolated component tests in invoices_management. */
import { useState, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';

import enMessages from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/locales/superadmin_billing_invoices_management_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/locales/superadmin_billing_invoices_management_hi.json';


interface SuperadminFeatureHarnessProps {
  children: ReactNode;
  queryClient?: QueryClient;
  locale?: 'en' | 'hi';
}

export default function SuperadminBillingInvoicesManagementHarness({ children, queryClient, locale = 'en' }: SuperadminFeatureHarnessProps) {
  const [defaultQueryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 }, mutations: { retry: false } } }));
  const client = queryClient ?? defaultQueryClient;
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
