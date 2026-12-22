import { getRequestConfig } from 'next-intl/server';
import { appLocale, appTimeZone } from '@/i18n/locale';
import { activeMessages } from '@/i18n/active_messages';

export default getRequestConfig(async () => ({ locale: appLocale, messages: activeMessages, timeZone: appTimeZone }));
