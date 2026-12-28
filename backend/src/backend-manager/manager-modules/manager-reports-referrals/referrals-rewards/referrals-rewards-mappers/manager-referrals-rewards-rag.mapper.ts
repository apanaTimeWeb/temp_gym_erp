// RESPONSIBILITY: Local markdown RAG mappers for ?format=rag with PII phone masking (Rule 117).
// FLOW: QueryController @RagResponse -> ResponseInterceptor -> text/markdown; charset=utf-8.

import { maskPhoneForSafeOutput } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-domain/manager-referrals-rewards.domain';

import type {
  ReferralKpisWire,
  ReferralWire,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';

/** Renders referral KPIs as concise markdown bullets. */
export function mapReferralKpisToRag(kpis: ReferralKpisWire): string {
  return [
    '# Referrals & Rewards KPIs',
    `- Total Referrals: ${kpis.totalReferrals}`,
    `- Total Converted: ${kpis.totalConverted}`,
    `- Pending Rewards: ${kpis.pendingRewards}`,
    `- Claimed Rewards: ${kpis.claimedRewards}`,
    `- Conversion Rate: ${kpis.conversionRate}%`,
    `- Total Rewards Paid Out (minor ${kpis.currency}): ${kpis.totalRewardsPaidOut}`,
  ].join('\n');
}

/** Renders a list of referrals as a PII-masked markdown table. */
export function mapReferralsListToRag(items: ReferralWire[]): string {
  if (items.length === 0) return '# Referrals & Rewards\nNo referrals found.';
  const header = '| Referrer | Referee | Phone | Date | Status | Reward | Minor Units |';
  const divider = '|---|---|---|---|---|---|---|';
  const rows = items.map(
    (item) =>
      `| ${item.referrerName} (${item.referrerId}) | ${item.refereeName} | ${maskPhoneForSafeOutput(item.refereePhone)} | ${item.dateReferred} | ${item.status} | ${item.rewardStatus} | ${item.rewardAmount} ${item.currency} |`,
  );
  return ['# Referrals & Rewards', header, divider, ...rows].join('\n');
}

/** Renders a single referral detail record as PII-masked markdown. */
export function mapReferralDetailToRag(item: ReferralWire): string {
  return [
    `# Referral ${item.id}`,
    `- Referrer: ${item.referrerName} (${item.referrerId})`,
    `- Referee: ${item.refereeName} (${maskPhoneForSafeOutput(item.refereePhone)})`,
    `- Date Referred: ${item.dateReferred}`,
    `- Status: ${item.status}`,
    `- Reward Status: ${item.rewardStatus} (${item.rewardType})`,
    `- Reward Amount (minor ${item.currency}): ${item.rewardAmount}`,
    ...(item.conversionDate ? [`- Conversion Date: ${item.conversionDate}`] : []),
    ...(item.planJoined ? [`- Plan Joined: ${item.planJoined}`] : []),
    ...(item.rewardExpiryDate ? [`- Reward Expiry Date: ${item.rewardExpiryDate}`] : []),
  ].join('\n');
}
