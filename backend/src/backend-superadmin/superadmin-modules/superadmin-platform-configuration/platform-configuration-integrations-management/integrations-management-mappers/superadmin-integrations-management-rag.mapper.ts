// RESPONSIBILITY: Projects integrations overview to escaped secret-free markdown for ?format=rag (Rule 117).
// FLOW: @RagResponse(mapIntegrationsOverviewToRag) -> ResponseInterceptor -> text/markdown output.

import type { IntegrationsOverviewPayload } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-types/superadmin-integrations-management.types';

function safeCell(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
}

/** Formats integration health & counts without exposing secrets, hashes, tenant IDs, or key labels. */
export function mapIntegrationsOverviewToRag(payload: unknown): string {
  const overview = payload as IntegrationsOverviewPayload | undefined;
  const integrations = overview?.integrations ?? [];
  const webhooks = overview?.webhooks ?? [];
  const keys = overview?.keys ?? [];
  const activeKeys = keys.filter((k) => k.status === 'ACTIVE').length;
  const lines = [
    '# Platform Integrations & Developer Access Summary',
    '',
    `Integrations: ${integrations.length} | Webhook Events: ${webhooks.length} | Active API Keys: ${activeKeys}`,
    '',
  ];
  for (const item of integrations) {
    lines.push(
      `- **${safeCell(item.name)}** (${safeCell(item.type)}) | Status: ${item.status} | Health: ${item.health}% | Failed: ${item.failedEvents}`,
    );
  }
  return `${lines.join('\n')}\n`;
}
