// RESPONSIBILITY: Projects platform team summary into PII-free markdown for ?format=rag responses (Rule 117).
// FLOW: @RagResponse(mapSuperadminTeamToRag) -> ResponseInterceptor -> text/markdown (no emails/IDs).

import type { SuperadminTeamResponsePayload } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-types/superadmin-team-management.types';

/** Formats team overview counts without exposing personal email addresses. */
export function mapSuperadminTeamToRag(payload: unknown): string {
  const data = payload as SuperadminTeamResponsePayload;
  if (!data) {
    return '# Platform Team\nNo data.\n';
  }
  return [
    '# Platform Team Overview',
    `- Team Members: ${data.users.length}`,
    `- Roles: ${data.roles.length}`,
    `- Alert Rules: ${data.alerts.length}`,
    '',
  ].join('\n');
}
