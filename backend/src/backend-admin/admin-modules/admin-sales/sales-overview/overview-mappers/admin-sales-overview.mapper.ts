// RESPONSIBILITY: Pure mappers merging payment/member time buckets and formatting referral rows with BIGINT safety (Rule 109).
// FLOW: QueryService -> mergeOverviewSeries() / mapReferralRows().

import type {
  OverviewDataPoint,
  RawMemberBucketRow,
  RawPaymentBucketRow,
  RawReferralRevenueRow,
  ReferralDataPoint,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-types/admin-sales-overview.types';

function toSafeMinorInt(minorStr: string): number {
  const n = BigInt(minorStr || '0');
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  if (n < 0n) return 0;
  return Number(n > max ? max : n);
}

/** Merges settled payment revenue buckets with real new-member count buckets preserving genuine zeros. */
export function mergeOverviewSeries(
  paymentRows: readonly RawPaymentBucketRow[],
  memberRows: readonly RawMemberBucketRow[],
  currency: string,
): OverviewDataPoint[] {
  const map = new Map<string, { revenueMinor: bigint; newMembers: number }>();

  for (const row of paymentRows) {
    const prev = map.get(row.bucket_date) ?? { revenueMinor: 0n, newMembers: 0 };
    prev.revenueMinor += BigInt(row.revenue_minor || '0');
    map.set(row.bucket_date, prev);
  }
  for (const row of memberRows) {
    const prev = map.get(row.bucket_date) ?? { revenueMinor: 0n, newMembers: 0 };
    prev.newMembers += Number(row.new_members || 0);
    map.set(row.bucket_date, prev);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => {
      const revenueMinor = val.revenueMinor.toString();
      return {
        date,
        revenue: toSafeMinorInt(revenueMinor),
        newMembers: val.newMembers,
        revenueMinor,
        currency,
      };
    });
}

export function mapReferralRows(rows: readonly RawReferralRevenueRow[]): ReferralDataPoint[] {
  return rows.map((row) => ({
    source: row.source,
    sourceCode: row.source_code,
    revenue: toSafeMinorInt(row.revenue_minor),
    revenueMinor: row.revenue_minor || '0',
    currency: row.currency,
    transactionCount: Number(row.transaction_count || 0),
  }));
}
