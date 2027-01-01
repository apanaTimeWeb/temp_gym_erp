// RESPONSIBILITY: Local PII-free Markdown projection for GET /superadmin/usage-meters?format=rag (Rule 117).
// FLOW: @RagResponse(mapUsageMetersToRag) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type { UsageMeterWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-types/superadmin-billing-usage-meters-dashboard.types';

function safeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

/** Projects tenant usage meters into concise Markdown omitting contact/PII data. */
export function mapUsageMetersToRag(items: UsageMeterWireItem[]): string {
  if (!Array.isArray(items) || items.length === 0) {
    return '# Superadmin Usage Meters\n\nNo usage meters matched the supplied date window.';
  }
  const lines = [
    '# Superadmin Usage Meters',
    '',
    '| Tenant | SMS | WhatsApp | Emails | API Calls | Storage (GB) | Members | Staff | Cycle End |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
  ];
  for (const m of items) {
    const usedGb = (m.databaseGb + m.mediaGb).toFixed(2);
    lines.push(
      `| ${safeCell(m.tenantName)} | ${m.smsSent}/${m.smsLimit} | ${m.whatsappMessagesSent}/${m.whatsappLimit} | ${m.emailsSent}/${m.emailLimit} | ${m.apiCallsCount} | ${usedGb}/${m.storageLimitGb} | ${m.activeMembers}/${m.memberLimit} | ${m.staffCount}/${m.staffLimit} | ${m.billingCycleEnd} |`,
    );
  }
  return lines.join('\n');
}
