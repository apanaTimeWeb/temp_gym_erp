// RESPONSIBILITY: Projects gym detail overview to PII-free RAG markdown (Rules 35, 117).
// FLOW: @RagResponse(mapSuperadminGymDetailToRag) -> ResponseInterceptor -> text/markdown.

import type { SuperadminGymDetailPayload } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

function safeLine(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
}

/** Emits compact markdown strictly excluding owner name, email, phone, GST, and address. */
export function mapSuperadminGymDetailToRag(payload: unknown): string {
  const detail = payload as SuperadminGymDetailPayload | null | undefined;
  if (!detail) {
    return '# Gym Detail\nNo record.\n';
  }
  return [
    `# Gym Detail: ${safeLine(detail.gymName)}`,
    `- Status: ${detail.status}`,
    `- Plan: ${safeLine(detail.plan)}`,
    `- Members: ${detail.memberCount}`,
    `- Health Score: ${detail.health.score}`,
    `- Failed Payments: ${detail.billing.failedPayments}`,
    `- Open Tickets: ${detail.support.openTickets}`,
    `- Usage Metrics: ${detail.usage.length}`,
    `- DB Version: ${safeLine(detail.databaseVersion)}`,
    `- Recent Events: ${detail.activity.length}`,
    '',
  ].join('\n');
}
