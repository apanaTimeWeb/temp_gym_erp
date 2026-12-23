// RESPONSIBILITY: Declares raw SQL row, UTC window, and wire response types for analytics-reports-center (Rule 0A.2 #7).
// FLOW: ReadRepository -> RawRevenueReportRow -> Mapper -> RevenueRowWire matching FE RevenueRowSchema 1:1.

/** UTC half-open window bounds with DoS-capped series start for monthly generate_series. */
export interface RevenueUtcWindow {
  readonly rangeStart: Date;
  readonly seriesStart: Date;
  readonly rangeEnd: Date;
}

/** Raw PostgreSQL aggregate row returned per UTC month bucket. */
export interface RawRevenueReportRow {
  readonly month_label: string;
  readonly mrr_minor: string;
  readonly new_revenue_minor: string;
  readonly cancelled_revenue_minor: string;
  readonly tenant_count: number | string;
}

/** Wire-format monthly revenue record matching frontend RevenueRowSchema 1:1 (minor units). */
export interface RevenueRowWire {
  readonly month: string;
  readonly mrr: number;
  readonly newRevenue: number;
  readonly cancelledRevenue: number;
  readonly netRevenue: number;
  readonly tenantCount: number;
}
