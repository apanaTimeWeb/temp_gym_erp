// RESPONSIBILITY: Projects affiliate list/detail payloads into PII-masked RAG markdown (Rules 35 & 117).
// FLOW: QueryController (?format=rag) -> mapAffiliateToRag() / mapAffiliateListToRag() -> text/markdown.

import { maskEmail } from '@/core/utils/sanitization.utils';

import type { AffiliateWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';

/** Projects a single affiliate partner omitting raw email and payout details. */
export function mapAffiliateToRag(affiliate: AffiliateWireItem): string {
  return [
    `# Affiliate: ${affiliate.name}`,
    `- **Referral Code:** ${affiliate.referralCode}`,
    `- **Email:** ${maskEmail(affiliate.email)}`,
    `- **Status:** ${affiliate.status}`,
    `- **Currency:** ${affiliate.currency}`,
    `- **Commission Rate:** ${affiliate.commissionRate ?? 0}%`,
    `- **Earned (minor):** ${affiliate.commissionEarned}`,
    `- **Pending Payout (minor):** ${affiliate.pendingPayout ?? 0}`,
    `- **Total Referred:** ${affiliate.totalReferred}`,
  ].join('\n');
}

/** Projects paginated affiliate list into compact RAG markdown without raw PII. */
export function mapAffiliateListToRag(items: readonly AffiliateWireItem[]): string {
  if (items.length === 0) {
    return '# Affiliates\nNo affiliate partners match the current filter.';
  }
  const rows = items.map(
    (item) =>
      `- ${item.name} (${item.referralCode}) | ${maskEmail(item.email)} | ${item.status} | earned=${item.commissionEarned} ${item.currency}`,
  );
  return ['# Affiliates', ...rows].join('\n');
}
