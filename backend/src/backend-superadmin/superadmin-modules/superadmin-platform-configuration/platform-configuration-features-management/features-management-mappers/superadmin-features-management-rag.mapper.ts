// RESPONSIBILITY: Projects feature flag overview to escaped PII-free markdown for ?format=rag (Rule 117).
// FLOW: @RagResponse(mapFeaturesOverviewToRag) -> ResponseInterceptor -> text/markdown output.

import type { FeaturesOverviewPayload } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-types/superadmin-features-management.types';

function safeCell(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
}

/** Formats flags and release-note counts into escaped markdown strictly omitting tenant IDs and user PII. */
export function mapFeaturesOverviewToRag(payload: unknown): string {
  const overview = payload as FeaturesOverviewPayload | undefined;
  const flags = overview?.flags ?? [];
  const notes = overview?.notes ?? [];
  const lines = [
    '# Platform Feature Flags & Rollout Summary',
    '',
    `Total Flags: ${flags.length} | Release Notes: ${notes.length}`,
    '',
  ];
  for (const flag of flags) {
    lines.push(
      `- **${safeCell(flag.name)}** | Global: ${flag.isGlobalEnabled ? 'ENABLED' : 'DISABLED'} | Canary Gyms: ${flag.enabledTenantIds.length}`,
    );
  }
  return `${lines.join('\n')}\n`;
}
