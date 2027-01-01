// RESPONSIBILITY: Escaped secret-free Markdown formatters for infrastructure GET ?format=rag projections (Rule 117).
// FLOW: QueryController @RagResponse -> omits internal IPs, host credentials, and raw error stacks.

import type {
  InfrastructureApiHealthWire,
  InfrastructureNodeWire,
  InfrastructureUptimePointWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-types/superadmin-infrastructure.types';

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

/** Formats probed node statuses into an escaped Markdown table. */
export function mapInfrastructureNodesToRag(items: readonly InfrastructureNodeWire[]): string {
  const lines = [
    '# Infrastructure Nodes',
    '',
    `Probed nodes: ${items.length}`,
    '',
    '| ID | Name | Status | Memory % | Uptime |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const node of items) {
    lines.push(
      `| ${escapeMd(node.id)} | ${escapeMd(node.name)} | ${node.status} | ${node.memoryPercent ?? 'N/A'} | ${escapeMd(node.uptime)} |`,
    );
  }
  return lines.join('\n');
}

/** Formats historical uptime samples into escaped Markdown summary. */
export function mapUptimeHistoryToRag(points: readonly InfrastructureUptimePointWire[]): string {
  if (points.length === 0) {
    return '# Infrastructure Uptime History\n\nNo historical uptime samples are persisted yet.';
  }
  const latest = points[points.length - 1]!;
  return [
    '# Infrastructure Uptime History',
    '',
    `- **Samples:** ${points.length}`,
    `- **Latest:** ${escapeMd(latest.timestamp)} (${latest.uptimePercent}%)`,
  ].join('\n');
}

/** Formats live API health summary and incident counts into Markdown. */
export function mapApiHealthToRag(health: InfrastructureApiHealthWire): string {
  return [
    '# Infrastructure API Health',
    '',
    `- **Requests / min:** ${health.summary.requestsPerMinute}`,
    `- **Errors %:** ${health.summary.errorsPercent}`,
    `- **p50 / p95 / p99 (ms):** ${health.summary.p50} / ${health.summary.p95} / ${health.summary.p99}`,
    `- **Tracked endpoints:** ${health.endpoints.length}`,
    `- **Recent failed outbox incidents:** ${health.incidents.length}`,
  ].join('\n');
}
