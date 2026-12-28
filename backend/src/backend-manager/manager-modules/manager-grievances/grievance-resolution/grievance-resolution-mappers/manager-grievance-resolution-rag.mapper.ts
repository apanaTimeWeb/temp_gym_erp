// RESPONSIBILITY: Local zero-dependency Markdown RAG formatters for grievance-resolution GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8 (masks member PII).

import type {
  GrievanceStatsWire,
  GrievanceTicketWire,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-types/manager-grievance-resolution.types';

function maskName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Anonymous';
  return parts.map((p) => (p.length <= 1 ? '*' : `${p[0]}***`)).join(' ');
}

/** Formats branch grievance list into PII-redacted Markdown bullets. */
export function mapGrievanceListToRag(tickets: readonly GrievanceTicketWire[]): string {
  if (tickets.length === 0) return '# Grievances\n\nNo matching grievances found.';
  const lines = tickets.map(
    (t) =>
      `- **${maskName(t.memberName)}** | Category: ${t.category} | Status: ${t.status} | Logged: ${t.loggedAt.slice(0, 10)} | Summary: ${t.subject}`,
  );
  return `# Grievances (${tickets.length} returned)\n\n${lines.join('\n')}`;
}

/** Formats a single grievance ticket detail into Markdown (masks reporter name and omits internal IDs). */
export function mapGrievanceDetailToRag(ticket: GrievanceTicketWire): string {
  const resolutionBlock = ticket.resolutionNote
    ? `\n- Resolved At: ${ticket.resolvedAt ?? 'N/A'}\n- Resolution Note: ${ticket.resolutionNote}`
    : '';
  return `# Grievance Ticket\n\n- Member: ${maskName(ticket.memberName)}\n- Category: ${ticket.category}\n- Status: ${ticket.status}\n- Logged At: ${ticket.loggedAt}\n- Subject: ${ticket.subject}\n- Issue: ${ticket.issue}${resolutionBlock}`;
}

/** Formats branch grievance KPI counters into Markdown summary. */
export function mapGrievanceStatsToRag(stats: GrievanceStatsWire): string {
  return `# Grievance Queue Stats\n\n- Total: ${stats.total}\n- Open: ${stats.open}\n- Resolving: ${stats.resolving}\n- Investigating: ${stats.investigating}\n- Resolved: ${stats.resolved}\n- Closed: ${stats.closed}`;
}
