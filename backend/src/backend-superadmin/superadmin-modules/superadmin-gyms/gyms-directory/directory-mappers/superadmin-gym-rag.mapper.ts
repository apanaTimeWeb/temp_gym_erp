// RESPONSIBILITY: Projects gym directory records to PII-free markdown for ?format=rag responses (Rule 117).
// FLOW: @RagResponse(mapSuperadminGymsToRag) -> ResponseInterceptor -> text/markdown output.

import type { SuperadminGymWireRecord } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';

/** Formats a single gym or list into compact markdown strictly omitting emails, phones, GST, and addresses. */
export function mapSuperadminGymsToRag(payload: unknown): string {
  const items = Array.isArray(payload)
    ? (payload as SuperadminGymWireRecord[])
    : [payload as SuperadminGymWireRecord];
  const lines = ['# Platform Gyms Directory', ''];
  for (const gym of items) {
    if (!gym) {
      continue;
    }
    lines.push(
      `- **${gym.gymName}** (\`${gym.code}\`) | Status: ${gym.status} | Provisioning: ${gym.provisioningStatus} | Plan: ${gym.plan} | Members: ${gym.memberCount}`,
    );
  }
  return `${lines.join('\n')}\n`;
}
