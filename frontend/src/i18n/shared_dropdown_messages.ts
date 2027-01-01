import { appLocale } from '@/i18n/locale';
import type { AppLocale } from '@/i18n/locale';

// Shared, zero-business control copy; aligned with the host deployment locale.
const messages = {
  en: { select: 'Select...', search: 'Search...', empty: 'No options found' },
  hi: { select: 'चुनें…', search: 'खोजें…', empty: 'कोई विकल्प नहीं मिला' },
} satisfies Record<AppLocale, { select: string; search: string; empty: string }>;

export const dropdownCopy = messages[appLocale];
