// RESPONSIBILITY: Autonomous PII-free RAG markdown formatters for blacklist GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local rag mapper -> text/markdown (strips phone/email).

import type {
  BlacklistedMemberWire,
  BlacklistKpiWire,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';

/** Projects paginated blacklist entries into PII-stripped markdown bullet points. */
export function mapBlacklistListToRag(entries: BlacklistedMemberWire[]): string {
  if (entries.length === 0) {
    return '# Member Blacklist\n\nNo matching blacklist entries found.';
  }
  const lines = entries.map(
    (entry) =>
      `- **${entry.memberName}** (${entry.memberCode}) | Scope: ${entry.scope} | Branches: ${entry.assignedGymNames.join(', ') || 'None'} | Active: ${entry.isActive ? 'Yes' : 'No'} | Date: ${entry.blacklistedAt} | Reason: ${entry.reason}`,
  );
  return ['# Member Blacklist', '', ...lines].join('\n');
}

/** Projects blacklist KPI summary counters into compact markdown bullets. */
export function mapBlacklistKpisToRag(kpis: BlacklistKpiWire): string {
  return [
    '# Member Blacklist KPIs',
    '',
    `- Total Active Blacklisted: ${kpis.totalBlacklisted}`,
    `- Global Bans: ${kpis.globalBans}`,
    `- Branch-Specific Bans: ${kpis.gymSpecificBans}`,
    `- Added This Month: ${kpis.addedThisMonth}`,
  ].join('\n');
}
