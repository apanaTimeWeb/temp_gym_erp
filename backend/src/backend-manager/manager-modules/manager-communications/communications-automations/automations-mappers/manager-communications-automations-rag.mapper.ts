// RESPONSIBILITY: Local zero-dependency Markdown RAG formatters for communications-automations GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8.

import type { CommAutomationWire } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-types/manager-communications-automations.types';

/** Formats branch automation rules list into token-efficient Markdown bullets. */
export function mapCommAutomationsListToRag(items: readonly CommAutomationWire[]): string {
  if (items.length === 0) return '# Communication Automations\n\nNo automation rules configured.';
  const lines = items.map(
    (a) =>
      `- **${a.title}** (${a.type}) | Channel: ${a.channel} | Enabled: ${a.enabled ? 'YES' : 'NO'} | Time: ${a.sendTime}`,
  );
  return `# Communication Automations (${items.length} returned)\n\n${lines.join('\n')}`;
}

/** Formats a single automation rule into Markdown (omits internal actor/tenant UUIDs). */
export function mapCommAutomationDetailToRag(item: CommAutomationWire): string {
  return `# Automation: ${item.title}\n\n- Type: ${item.type}\n- Enabled: ${item.enabled ? 'YES' : 'NO'}\n- Channel: ${item.channel}\n- Send Time: ${item.sendTime}\n- Description: ${item.description}\n- Template: ${item.messageTemplate}`;
}
