// RESPONSIBILITY: Pure local RAG markdown projection mapper for ?format=rag responses with strict secret masking (Rule 117).
// FLOW: @RagResponse(mapper) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type {
  AdminSettingsPayload,
  SettingsRolePermissionReferenceWire,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';

/** Projects masked tenant settings aggregate into token-efficient Markdown (never exposes raw secrets). */
export function mapSettingsToRag(data: AdminSettingsPayload): string {
  const apiKeyStatus = data.integration.apiKey ? 'configured (masked)' : 'not configured';
  const webhookSecretStatus = data.payment.razorpayWebhookSecret
    ? 'configured (masked)'
    : 'not configured';

  return [
    '# Gym Settings Overview',
    `- **Gym Name**: ${data.profile.gymName || 'Unconfigured'}`,
    `- **City**: ${data.profile.city || 'Unconfigured'}`,
    `- **Timezone**: ${data.general.timezone}`,
    `- **Language**: ${data.general.language}`,
    `- **Date Format**: ${data.general.dateFormat}`,
    `- **Maintenance Mode**: ${data.general.maintenanceMode ? 'enabled' : 'disabled'}`,
    `- **2FA (Read-Only)**: ${data.general.twoFactorAuth ? 'enabled' : 'disabled'}`,
    `- **GST Rate**: ${data.gst.taxRate}% (State ${data.gst.stateCode})`,
    `- **Razorpay**: ${data.payment.razorpayEnabled ? 'enabled' : 'disabled'} | Webhook Secret: ${webhookSecretStatus}`,
    `- **UPI**: ${data.payment.upiEnabled ? 'enabled' : 'disabled'} | Cash: ${data.payment.cashEnabled ? 'enabled' : 'disabled'}`,
    `- **Integration API Key**: ${apiKeyStatus}`,
  ].join('\n');
}

/** Projects role defaults and tenant overrides into concise Markdown. */
export function mapRolesReferenceToRag(data: SettingsRolePermissionReferenceWire): string {
  const lines = ['# Role Permission Reference'];
  if (data.roleDefaults.length === 0) {
    lines.push('- No role defaults seeded.');
  } else {
    for (const entry of data.roleDefaults) {
      const granted = Object.values(entry.permissions).filter(Boolean).length;
      const total = Object.keys(entry.permissions).length;
      lines.push(`- **${entry.role}**: ${granted}/${total} permissions granted`);
    }
  }
  lines.push(`- **Tenant Overrides**: ${data.gymOverrides.length} role override group(s)`);
  return lines.join('\n');
}
