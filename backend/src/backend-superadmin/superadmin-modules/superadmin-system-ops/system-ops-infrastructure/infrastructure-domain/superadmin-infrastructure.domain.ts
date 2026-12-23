// RESPONSIBILITY: Pure uptime formatter and cumulative Prometheus histogram helpers (Rules 75, 89).
// FLOW: Metrics parser and QueryService -> superadmin-infrastructure.domain.ts (zero Nest/DB/Redis imports).

/** Formats seconds into compact uptime label (e.g. "2d 4h" or "1h 12m"). */
export function formatUptimeDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

/** Estimates percentile in milliseconds from cumulative histogram buckets. */
export function estimateHistogramPercentileMs(
  buckets: ReadonlyMap<number, number>,
  quantile: number,
): number {
  const sorted = [...buckets.entries()]
    .filter(([le]) => Number.isFinite(le))
    .sort((a, b) => a[0] - b[0]);
  const total = sorted.reduce((max, [, count]) => Math.max(max, count), 0);
  if (total <= 0) return 0;
  const target = total * quantile;
  for (const [leSeconds, count] of sorted) {
    if (count >= target) return Math.round(leSeconds * 1000);
  }
  const last = sorted[sorted.length - 1];
  return last ? Math.round(last[0] * 1000) : 0;
}

/** Merges cumulative Prometheus histogram series by carrying forward each series count across bounds. */
export function mergeCumulativeSeries(
  seriesList: readonly Map<number, number>[],
): Map<number, number> {
  const bounds = [
    ...new Set(seriesList.flatMap((m) => [...m.keys()].filter(Number.isFinite))),
  ].sort((a, b) => a - b);
  const merged = new Map<number, number>();
  for (const le of bounds) {
    let sum = 0;
    for (const s of seriesList) {
      let carried = 0;
      for (const [bLe, count] of s.entries()) {
        if (Number.isFinite(bLe) && bLe <= le && count > carried) carried = count;
      }
      sum += carried;
    }
    merged.set(le, sum);
  }
  return merged;
}
