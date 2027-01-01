// RESPONSIBILITY: Local zero-dependency Markdown RAG formatters for inquiries-pipeline GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8 (masks PII).

import type {
  InquiryListDataWire,
  InquiryPlanOptionWire,
  InquiryPlanSnapshotWire,
  InquiryStatsWire,
  InquiryWire,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';

function maskPhone(phone: string): string {
  const clean = phone.trim();
  if (clean.length <= 4) return '****';
  return `${clean.slice(0, 2)}****${clean.slice(-4)}`;
}

/** Formats paginated inquiries list into token-efficient Markdown bullets. */
export function mapInquiriesListToRag(payload: InquiryListDataWire): string {
  if (payload.inquiries.length === 0) return '# Inquiries\n\nNo matching inquiries found.';
  const lines = payload.inquiries.map(
    (inq) =>
      `- **${inq.name}** | Status: ${inq.status} | Interest: ${inq.interest || 'N/A'} | Phone: ${maskPhone(inq.phone)} | Source: ${inq.source ?? 'N/A'}`,
  );
  return `# Inquiries (${payload.total} total)\n\n${lines.join('\n')}`;
}

/** Formats a single inquiry record into Markdown (masks phone, omits raw internal metadata). */
export function mapInquiryDetailToRag(inq: InquiryWire): string {
  const logs =
    inq.followUpLogs && inq.followUpLogs.length > 0
      ? `\n\n## Follow-Up Logs\n${inq.followUpLogs.map((l) => `- ${l.date}: ${l.note}`).join('\n')}`
      : '';
  return `# Inquiry: ${inq.name}\n\n- Status: ${inq.status}\n- Interest: ${inq.interest || 'N/A'}\n- Phone: ${maskPhone(inq.phone)}\n- Source: ${inq.source ?? 'N/A'}\n- Next Follow-Up: ${inq.followUpDate ?? 'None'}\n- Notes: ${inq.notes ?? 'None'}${logs}`;
}

/** Formats inquiry KPI counters into Markdown summary. */
export function mapInquiryStatsToRag(stats: InquiryStatsWire): string {
  return `# Inquiry Pipeline Stats\n\n- Total: ${stats.total}\n- New: ${stats.new}\n- Follow-Up: ${stats.followUp}\n- Converted: ${stats.converted}\n- Lost: ${stats.lost}`;
}

/** Formats membership plan names lookup into Markdown bullets. */
export function mapInquiryPlansToRag(plans: readonly InquiryPlanOptionWire[]): string {
  if (plans.length === 0) return '# Inquiry Plans\n\nNo active plans found.';
  return `# Inquiry Plans\n\n${plans.map((p) => `- ${p.name}`).join('\n')}`;
}

/** Formats membership plan minor-unit pricing snapshot into Markdown table. */
export function mapInquiryPlansSnapshotToRag(plans: readonly InquiryPlanSnapshotWire[]): string {
  if (plans.length === 0) return '# Plan Pricing Snapshots\n\nNo active plans found.';
  const rows = plans.map(
    (p) =>
      `| ${p.name} | ${p.currency} | ${p.price1Month} | ${p.price3Month} | ${p.price6Month} | ${p.price12Month} |`,
  );
  return `# Plan Pricing Snapshots (minor units)\n\n| Plan | Currency | 1M | 3M | 6M | 12M |\n|---|---|---|---|---|---|\n${rows.join('\n')}`;
}
