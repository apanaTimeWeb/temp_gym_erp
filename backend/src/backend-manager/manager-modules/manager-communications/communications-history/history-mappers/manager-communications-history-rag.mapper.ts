// RESPONSIBILITY: Local zero-dependency Markdown RAG formatters for communications-history GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8.

import type {
  HistoryCampaignsListPayload,
  HistoryKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-types/manager-communications-history.types';

/** Formats paginated campaign history into token-efficient Markdown bullets (omits raw message bodies). */
export function mapHistoryCampaignsToRag(payload: HistoryCampaignsListPayload): string {
  if (payload.campaigns.length === 0) {
    return '# Communication History\n\nNo campaigns found.';
  }
  const lines = payload.campaigns.map(
    (c) =>
      `- **${c.title}** | Channel: ${c.channel} | Segment: ${c.segmentLabel} | Status: ${c.status} | Recipients: ${c.recipientCount} | Sent: ${c.sentCount} | Failed: ${c.failedCount} | At: ${c.sentAt}`,
  );
  return `# Communication History (${payload.campaigns.length} of ${payload.total})\n\n${lines.join('\n')}`;
}

/** Formats communication KPI summary into Markdown. */
export function mapHistoryKpisToRag(kpi: HistoryKpiWire): string {
  return [
    '# Communication KPIs',
    '',
    `- Total Sent: ${kpi.totalSent}`,
    `- WhatsApp Sent: ${kpi.whatsappSent}`,
    `- Email Sent: ${kpi.emailSent}`,
    `- Campaigns This Month: ${kpi.campaignsThisMonth}`,
  ].join('\n');
}
