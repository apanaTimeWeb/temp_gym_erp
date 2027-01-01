// RESPONSIBILITY: Local Markdown mappers powering ?format=rag across Unit 16 GET endpoints (Rule 117 — zero raw PII/account numbers).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8.

import type {
  TrainerEarningsDataWire,
  TrainerEarningsHistoryRowWire,
  TrainerEarningsKpisWire,
  TrainerEarningsPendingPayoutWire,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-types/trainer-earnings-overview-and-ledger.types';

/** Formats integer minor units as human-readable major decimal string for Markdown output only (Rule 109). */
function formatMinorForRag(amountMinor: number, currency: string): string {
  return `${currency} ${(amountMinor / 100).toFixed(2)}`;
}

/** Renders earnings KPIs as concise Markdown. */
export function mapEarningsKpisToRag(kpis: TrainerEarningsKpisWire): string {
  return [
    '# Trainer Earnings KPIs',
    '',
    `- Total Earnings: ${formatMinorForRag(kpis.totalEarnings, kpis.currency)}`,
    `- Pending Payouts: ${formatMinorForRag(kpis.pendingPayouts, kpis.currency)}`,
    `- Completed Sessions: ${kpis.sessionsCompleted}`,
  ].join('\n');
}

/** Renders pending payouts list as Markdown. */
export function mapPendingPayoutsToRag(items: TrainerEarningsPendingPayoutWire[]): string {
  const lines = ['# Pending Payouts', ''];
  if (items.length === 0) return [...lines, 'No pending payouts.'].join('\n');
  for (const item of items) {
    lines.push(`- **${item.period}**: ${formatMinorForRag(item.amount, item.currency)} (${item.status}, due ${item.dueDate})`);
  }
  return lines.join('\n');
}

/** Renders ledger history rows as Markdown. */
export function mapEarningsHistoryToRag(rows: TrainerEarningsHistoryRowWire[]): string {
  const lines = ['# Earnings History', ''];
  if (rows.length === 0) return [...lines, 'No earnings history found.'].join('\n');
  for (const row of rows) {
    lines.push(`- **${row.date}** [${row.type}] ${row.description}: ${formatMinorForRag(row.amount, row.currency)} (${row.status})`);
  }
  return lines.join('\n');
}

/** Renders combined earnings overview payload as Markdown. */
export function mapEarningsDataToRag(data: TrainerEarningsDataWire): string {
  return [
    mapEarningsKpisToRag(data.kpis),
    '',
    mapPendingPayoutsToRag(data.pendingPayouts),
    '',
    mapEarningsHistoryToRag(data.history),
  ].join('\n');
}
