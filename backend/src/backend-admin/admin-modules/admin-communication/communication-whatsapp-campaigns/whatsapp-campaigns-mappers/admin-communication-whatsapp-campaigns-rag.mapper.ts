// RESPONSIBILITY: Rule 117 Markdown RAG projections for campaigns recipients (masked phones only — Rule 35).
// FLOW: QueryController @RagResponse -> Markdown summary.

import type { CampaignRecipientsPayload } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-types/admin-communication-whatsapp-campaigns.types';

export function mapCampaignRecipientsToRag(data: CampaignRecipientsPayload): string {
  if (data.recipients.length === 0) {
    return '# Campaign Recipients\n\nNo recipients match this audience segment.';
  }
  const rows = data.recipients.map(
    (r) => `| ${r.name.replace(/\|/g, ' ')} | ${r.phone} | ${r.branchName.replace(/\|/g, ' ')} |`,
  );
  return ['# Campaign Recipients', '', '| Name | Phone (Masked) | Branch |', '|---|---|---|', ...rows].join('\n');
}
