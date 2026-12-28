// RESPONSIBILITY: Local zero-dependency Markdown RAG formatters for membership-lifecycle GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8 (masks phone PII).

import type {
  MembershipOverviewWire,
  PlanListDataWire,
  PlanWire,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';

function maskPhone(phone: string): string {
  const clean = phone.trim();
  return clean.length <= 4 ? '****' : `${clean.slice(0, 2)}****${clean.slice(-4)}`;
}

/** Formats plan list into token-efficient Markdown bullets with explicit minor units. */
export function mapPlansListToRag(payload: PlanListDataWire): string {
  if (payload.plans.length === 0) return '# Membership Plans\n\nNo matching plans found.';
  const lines = payload.plans.map(
    (p) =>
      `- **${p.name}** (${p.tier}) | 1M: ${p.price1Month} ${p.currency} (minor) | Active: ${p.isActive ? 'YES' : 'NO'} | Freeze: ${p.freezeAllowed ? 'YES' : 'NO'}`,
  );
  return `# Membership Plans (${payload.total} total)\n\n${lines.join('\n')}`;
}

/** Formats a single membership plan detail into Markdown. */
export function mapPlanDetailToRag(plan: PlanWire): string {
  return `# Plan: ${plan.name}\n\n- Tier: ${plan.tier}\n- Currency: ${plan.currency}\n- 1M: ${plan.price1Month} (minor)\n- 3M: ${plan.price3Month} (minor)\n- 6M: ${plan.price6Month} (minor)\n- 12M: ${plan.price12Month} (minor)\n- Freeze Allowed: ${plan.freezeAllowed ? 'YES' : 'NO'}\n- Active: ${plan.isActive ? 'YES' : 'NO'}\n- Features: ${plan.features.join(', ') || 'None'}`;
}

/** Formats membership overview into PII-masked Markdown summary. */
export function mapMembershipOverviewToRag(overview: MembershipOverviewWire): string {
  const renewals = overview.renewalCandidates
    .map((m) => `- ${m.name} (${maskPhone(m.phone)}) | Plan: ${m.planName || 'None'} | Expiry: ${m.expiryDate || 'N/A'}`)
    .join('\n');
  return `# Membership Overview\n\n- Total Members: ${overview.memberOptions.length}\n- Renewal Candidates: ${overview.renewalCandidates.length}\n\n${renewals || 'No renewal candidates.'}`;
}
