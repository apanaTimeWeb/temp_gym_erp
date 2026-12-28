// RESPONSIBILITY: Local zero-dependency Markdown RAG formatter with PII masking for segment recipient GET endpoint (Rules 35, 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type { CommRecipientWire } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';

/** Formats segment recipients into token-efficient Markdown bullets with masked phone/email PII. */
export function mapSegmentRecipientsToRag(items: readonly CommRecipientWire[]): string {
  if (items.length === 0) return '# Segment Recipients\n\nNo recipients match this segment.';
  const lines = items.map((r) => {
    const safePhone = maskPhone(r.phone);
    const safeEmail = r.email ? maskEmail(r.email) : 'N/A';
    const expiry = r.expiryDate || 'N/A';
    return `- **${r.name}** | Status: ${r.status} | Expiry: ${expiry} | PendingMinor: ${r.pendingAmountMinor} ${r.currency} | Phone: ${safePhone} | Email: ${safeEmail}`;
  });
  return `# Segment Recipients (${items.length} returned)\n\n${lines.join('\n')}`;
}
