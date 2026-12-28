// RESPONSIBILITY: Local zero-dependency Markdown RAG formatter with PII masking for business settings (Rules 35, 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type { ManagerAllSettingsWire } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';

/** Formats business settings into concise Markdown masking phone, email, and GSTIN PII. */
export function mapBusinessSettingsToRag(settings: ManagerAllSettingsWire): string {
  const safePhone = settings.gymProfile.phone ? maskPhone(settings.gymProfile.phone) : 'N/A';
  const safeEmail = settings.gymProfile.email ? maskEmail(settings.gymProfile.email) : 'N/A';
  const openDays = settings.operatingHours.filter((d) => d.isOpen).length;
  return [
    '# Business Settings',
    '',
    `- Gym: ${settings.gymProfile.gymName || 'Not configured'}`,
    `- Location: ${settings.gymProfile.city || 'N/A'}, ${settings.gymProfile.state || 'N/A'}`,
    `- Contact: ${safePhone} / ${safeEmail}`,
    `- Timezone: ${settings.preferences.timezone} | Language: ${settings.preferences.language}`,
    `- Open Days: ${openDays}/7`,
    `- Grace Period: ${settings.membershipSettings.gracePeriodDays}d | Max Freeze: ${settings.membershipSettings.maxFreezeDaysPerYear}d`,
    `- Notification Templates: ${settings.notificationTemplates.length}`,
  ].join('\n');
}
