'use client';

import React from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { appTimeZone } from '@/i18n/locale';
import type { AppLocale } from '@/i18n/locale';
import type { LocaleMessages } from '@/i18n/merge_locale_sources';

export function IntlProvider({ children, locale, messages }: { children: React.ReactNode; locale: AppLocale; messages: LocaleMessages }) {
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone={appTimeZone}>
      {children}
    </NextIntlClientProvider>
  );
}

export default IntlProvider;
