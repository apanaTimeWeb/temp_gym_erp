// RESPONSIBILITY: Pure local RAG markdown projection mapper for ?format=rag GET responses (Rule 117).
// FLOW: @RagResponse(mapper) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type {
  RolePermissionsWire,
  StaffOverrideWire,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';

/** Projects role default permission matrices into compact Markdown. */
export function mapRolePermissionsToRag(data: readonly RolePermissionsWire[]): string {
  const lines = ['# Role Permission Defaults'];
  if (data.length === 0) {
    lines.push('- No role permissions configured.');
    return lines.join('\n');
  }
  for (const entry of data) {
    const granted = Object.values(entry.permissions).filter(Boolean).length;
    const total = Object.keys(entry.permissions).length;
    lines.push(`- **${entry.role}**: ${granted}/${total} permissions granted`);
  }
  return lines.join('\n');
}

/** Projects per-staff permission overrides into compact Markdown. */
export function mapStaffOverridesToRag(data: readonly StaffOverrideWire[]): string {
  const lines = ['# Staff Permission Overrides'];
  if (data.length === 0) {
    lines.push('- No staff permission overrides configured.');
    return lines.join('\n');
  }
  for (const item of data) {
    const count = Object.keys(item.overrides).length;
    lines.push(`- **${item.staffName}** (${item.role}): ${count} override(s)`);
  }
  return lines.join('\n');
}
