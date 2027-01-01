import { appLocale } from '@/i18n/locale';
import type { AppLocale } from '@/i18n/locale';

// Shared zero-business control copy, using the same deployment locale as the host.
const messages = {
  en: { toggle: 'Toggle theme', light: 'Switch to Light Mode', dark: 'Switch to Dark Mode' },
  hi: { toggle: 'थीम बदलें', light: 'लाइट मोड पर जाएँ', dark: 'डार्क मोड पर जाएँ' },
} satisfies Record<AppLocale, { toggle: string; light: string; dark: string }>;

export const themeToggleCopy = messages[appLocale];
