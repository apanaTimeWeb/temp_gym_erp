import { appLocale } from '@/i18n/locale';
import type { AppLocale } from '@/i18n/locale';

const messages = {
  en: { title: 'No records found' },
  hi: { title: 'कोई रिकॉर्ड नहीं मिला' },
} satisfies Record<AppLocale, { title: string }>;

export const sharedEmptyStateCopy = messages[appLocale];
