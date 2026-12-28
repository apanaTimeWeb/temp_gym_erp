// RESPONSIBILITY: Local zero-dependency Markdown RAG formatters for maintenance-requests GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8 (minor units explicit).

import type {
  MaintenanceStatsWire,
  MaintenanceTicketWire,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-types/manager-maintenance-requests.types';

/** Formats branch maintenance queue list into token-efficient Markdown bullets. */
export function mapMaintenanceListToRag(tickets: readonly MaintenanceTicketWire[]): string {
  if (tickets.length === 0) return '# Maintenance Requests\n\nNo matching maintenance requests found.';
  const lines = tickets.map((t) => {
    const cost = t.estimatedCostMinor !== undefined ? `${t.estimatedCostMinor} ${t.currency} (minor)` : 'N/A';
    return `- **${t.equipment}** — ${t.title} | Priority: ${t.priority} | Status: ${t.status} | Cost: ${cost}`;
  });
  return `# Maintenance Requests (${tickets.length} returned)\n\n${lines.join('\n')}`;
}

/** Formats a single maintenance ticket detail into Markdown (omits internal actor/tenant IDs). */
export function mapMaintenanceDetailToRag(ticket: MaintenanceTicketWire): string {
  const cost =
    ticket.estimatedCostMinor !== undefined ? `${ticket.estimatedCostMinor} ${ticket.currency} (minor)` : 'N/A';
  return `# Maintenance Ticket\n\n- Title: ${ticket.title}\n- Equipment: ${ticket.equipment}\n- Priority: ${ticket.priority}\n- Status: ${ticket.status}\n- Vendor: ${ticket.assignedVendor ?? 'Unassigned'}\n- Estimated Cost: ${cost}\n- Reported At: ${ticket.reportedAt}\n- Resolved At: ${ticket.resolvedAt ?? 'Open'}`;
}

/** Formats branch maintenance KPI counters into Markdown summary. */
export function mapMaintenanceStatsToRag(stats: MaintenanceStatsWire): string {
  return `# Maintenance Queue Stats\n\n- Total: ${stats.total}\n- Open: ${stats.open}\n- In Progress: ${stats.inProgress}\n- Resolved: ${stats.resolved}\n- Completed: ${stats.completed}\n- Cancelled: ${stats.cancelled}\n- Open Estimated Cost: ${stats.openEstimatedCostMinor} ${stats.currency} (minor)`;
}
