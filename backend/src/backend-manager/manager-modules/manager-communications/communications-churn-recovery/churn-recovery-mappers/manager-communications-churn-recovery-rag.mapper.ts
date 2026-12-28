// RESPONSIBILITY: Local zero-dependency Markdown RAG formatters with PII masking for churn-recovery GET endpoints (Rules 35, 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type {
  ChurnedMemberWire,
  ChurnKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';

/** Formats churned members list into token-efficient Markdown bullets with masked phone/email PII. */
export function mapChurnedMembersToRag(items: readonly ChurnedMemberWire[]): string {
  if (items.length === 0) return '# Churned Members\n\nNo churned members found.';
  const lines = items.map((m) => {
    const safePhone = maskPhone(m.phone);
    const safeEmail = m.email ? maskEmail(m.email) : 'N/A';
    const state = m.recovered ? 'RECOVERED' : 'AT_RISK';
    return `- **${m.name}** (${m.plan}) | Exit: ${m.exitDate} (${m.daysSinceExit}d ago) | State: ${state} | Reason: ${m.reason} | Phone: ${safePhone} | Email: ${safeEmail}`;
  });
  return `# Churned Members (${items.length} returned)\n\n${lines.join('\n')}`;
}

/** Formats churn recovery KPI summary into Markdown. */
export function mapChurnKpisToRag(kpi: ChurnKpiWire): string {
  return [
    '# Churn Recovery KPIs',
    '',
    `- Total Churned: ${kpi.totalChurned}`,
    `- Churned This Month: ${kpi.churnedThisMonth}`,
    `- Recovery Rate: ${kpi.recoveryRate}%`,
    `- Average Days Since Exit: ${kpi.avgDaysSinceExit}`,
  ].join('\n');
}
