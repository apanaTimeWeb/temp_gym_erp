import { appMessages } from '@/i18n/messages';
import { hindiMessages } from '@/i18n/messages-hi';
import { appLocale } from '@/i18n/locale';
import type { AppLocale } from '@/i18n/locale';

export function getAppMessages(locale: AppLocale) {
  return locale === 'hi' ? hindiMessages : appMessages;
}

export const activeMessages = getAppMessages(appLocale);
