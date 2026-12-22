// RESPONSIBILITY: Supplies isolated query and i18n providers for store_order_management tests.
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

import enMessages from '@/app/frontend_manager/manager_sales_billing/store_order_management/locales/manager_store_products_en.json';

export interface ManagerStoreProductsHarnessProps {
  readonly children: ReactNode;
  readonly locale?: string;
  readonly messages?: Record<string, unknown>;
}

export function ManagerStoreProductsHarness({
  children,
  locale = 'en',
  messages = enMessages,
}: ManagerStoreProductsHarnessProps) {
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
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
