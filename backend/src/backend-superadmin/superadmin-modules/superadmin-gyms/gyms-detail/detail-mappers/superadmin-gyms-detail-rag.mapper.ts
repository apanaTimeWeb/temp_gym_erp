// RESPONSIBILITY: Projects gym detail overview to PII-free RAG markdown (Rule 117).
// FLOW: @RagResponse(mapSuperadminGymDetailToRag) -> ResponseInterceptor -> text/markdown.

import type { SuperadminGymDetailPayload } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

/** Emits compact markdown strictly excluding owner email, phone, GST, and address. */
export function mapSuperadminGymDetailToRag(payload: unknown): string {
  const detail = payload as SuperadminGymDetailPayload;
  if (!detail) {
    return '# Gym Detail\nNo record.\n';
  }
  return [
    `# Gym Detail: ${detail.gymName}`,
    `- Status: ${detail.status}`,
    `- Plan: ${detail.plan}`,
    `- Members: ${detail.memberCount}`,
    `- DB Version: ${detail.databaseVersion}`,
    `- Recent Events: ${detail.activity.length}`,
    '',
  ].join('\n');
}
