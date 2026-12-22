import { sanitizeSuperadminCommunicationBroadcastsMessage } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsFormApiErrors';

/** Surfaces verified safe domain feedback while hiding 5xx, SQL/ORM, and infrastructure details. */
export function resolveSuperadminCommunicationBroadcastsCampaignsFeedback(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof Error && error.name.endsWith('FormApiError')) {
    const statusCode = (error as { statusCode?: number }).statusCode;
    return sanitizeSuperadminCommunicationBroadcastsMessage(error.message, statusCode, fallback);
  }
  return fallback;
}

/** Masks phone numbers for list display without exposing full raw PII digits. */
export function maskBroadcastPhoneDisplay(phone: string | null | undefined): string {
  const trimmed = phone?.trim();
  if (!trimmed || trimmed.toUpperCase() === 'N/A') return '—';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}
