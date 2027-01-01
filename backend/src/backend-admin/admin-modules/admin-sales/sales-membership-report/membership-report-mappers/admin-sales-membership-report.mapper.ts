// RESPONSIBILITY: Pure BigInt mapper transforming TENANT_DB rows into FE membership report contract + Rule 109 minor fields.
// FLOW: QueryService -> mapSalesMembershipReport() -> JSON or RAG mapper.

import { SALES_MEM_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-constants/admin-sales-membership-report.constants';

import type {
  SalesMemReportDataView,
  SalesMemReportItemView,
  SalesMemReportRawPlanRow,
  SalesMemReportRawRefundSummary,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-types/admin-sales-membership-report.types';

function toBigIntSafe(raw: string | undefined | null): bigint {
  try {
    const val = BigInt(raw ?? '0');
    return val < 0n ? 0n : val;
  } catch {
    return 0n;
  }
}

function toSafeInt(val: bigint): number {
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  return Number(val > max ? max : val);
}

/** Maps per-plan rows and authoritative refund totals using BigInt minor-unit arithmetic (zero float math). */
export function mapSalesMembershipReport(
  rows: readonly SalesMemReportRawPlanRow[],
  refundSummary: SalesMemReportRawRefundSummary,
): SalesMemReportDataView {
  let totalReceivable = 0n;
  let totalReceived = 0n;
  let totalRemaining = 0n;
  let activeCount = 0;

  const report: SalesMemReportItemView[] = rows.map((r, idx) => {
    const rec = toBigIntSafe(r.receivableMinor);
    const got = toBigIntSafe(r.receivedMinor);
    const rem = toBigIntSafe(r.remainingMinor);
    const ref = toBigIntSafe(r.refundMinor);
    totalReceivable += rec;
    totalReceived += got;
    totalRemaining += rem;
    activeCount += Math.max(0, Number(r.activeMembers ?? 0));

    return {
      id: idx + 1,
      planId: r.planId,
      name: r.planName,
      plan: r.planName,
      currencyCode: r.currencyCode || SALES_MEM_REPORT_DEFAULTS.CURRENCY,
      totalMembers: Math.max(0, Number(r.totalMembers ?? 0)),
      activeMembers: Math.max(0, Number(r.activeMembers ?? 0)),
      revenue: toSafeInt(got),
      revenueMinor: got.toString(),
      receivable: toSafeInt(rec),
      receivableMinor: rec.toString(),
      received: toSafeInt(got),
      receivedMinor: got.toString(),
      remaining: toSafeInt(rem),
      remainingMinor: rem.toString(),
      refund: toSafeInt(ref),
      refundMinor: ref.toString(),
      refundAttributed: true,
      renewalCount: Math.max(0, Number(r.renewalCount ?? 0)),
      ...(r.referralSource ? { referralSource: r.referralSource } : {}),
      ...(r.couponCode ? { couponCode: r.couponCode } : {}),
    };
  });

  const refunds = toBigIntSafe(refundSummary.refundsMinor);
  const unattributedRefunds = toBigIntSafe(refundSummary.unattributedRefundsMinor);
  const netRevenue = totalReceived > refunds ? totalReceived - refunds : 0n;
  const currencyCode = rows[0]?.currencyCode || refundSummary.currencyCode || SALES_MEM_REPORT_DEFAULTS.CURRENCY;

  return {
    report,
    totals: {
      currencyCode,
      activeCount,
      revenue: toSafeInt(netRevenue),
      revenueMinor: netRevenue.toString(),
      totalReceivable: toSafeInt(totalReceivable),
      totalReceivableMinor: totalReceivable.toString(),
      totalReceived: toSafeInt(totalReceived),
      totalReceivedMinor: totalReceived.toString(),
      remaining: toSafeInt(totalRemaining),
      remainingMinor: totalRemaining.toString(),
      refunds: toSafeInt(refunds),
      refundsMinor: refunds.toString(),
      unattributedRefundsMinor: unattributedRefunds.toString(),
      refundAttributedByPlan: unattributedRefunds === 0n,
    },
  };
}
