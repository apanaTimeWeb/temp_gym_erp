// RESPONSIBILITY: Local zero-dependency Markdown RAG formatters for support-tickets GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8 (strips internal IDs).

import type {
  SupportTicketKpisWire,
  SupportTicketWire,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-types/manager-support-tickets.types';

/** Formats branch support ticket list into token-efficient Markdown bullets. */
export function mapSupportTicketsListToRag(tickets: readonly SupportTicketWire[]): string {
  if (tickets.length === 0) return '# Support Tickets\n\nNo matching support tickets found.';
  const lines = tickets.map(
    (t) =>
      `- **${t.ticketNumber}** — ${t.subject} | Category: ${t.category} | Priority: ${t.priority} | Status: ${t.status} | Messages: ${t.messages.length}`,
  );
  return `# Support Tickets (${tickets.length} returned)\n\n${lines.join('\n')}`;
}

/** Formats a single support ticket thread into Markdown (omits internal actor/tenant UUIDs). */
export function mapSupportTicketDetailToRag(ticket: SupportTicketWire): string {
  const thread =
    ticket.messages.length > 0
      ? `\n\n## Messages\n${ticket.messages.map((m) => `- [${m.senderRole}] ${m.sentAt}: ${m.message}`).join('\n')}`
      : '';
  return `# Support Ticket ${ticket.ticketNumber}\n\n- Subject: ${ticket.subject}\n- Category: ${ticket.category}\n- Priority: ${ticket.priority}\n- Status: ${ticket.status}\n- Updated At: ${ticket.updatedAt}\n- Description: ${ticket.description}${thread}`;
}

/** Formats branch support ticket KPI counters into Markdown summary. */
export function mapSupportTicketStatsToRag(stats: SupportTicketKpisWire): string {
  return `# Support Ticket Stats\n\n- Total: ${stats.totalTickets}\n- Open: ${stats.openTickets}\n- In Progress: ${stats.inProgressTickets}\n- Resolved: ${stats.resolvedTickets}`;
}
