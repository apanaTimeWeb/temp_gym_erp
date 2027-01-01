// RESPONSIBILITY: Pure framework-free domain model for monthly SaaS revenue report records (Rule 89).
// FLOW: Mapper converts RawRevenueReportRow -> RevenueReportDomainModel -> RevenueRowWire.

/** Pure monthly SaaS revenue snapshot isolating financial aggregation from ORM/Express. */
export interface RevenueReportDomainModel {
  readonly month: string;
  readonly mrrMinor: number;
  readonly newRevenueMinor: number;
  readonly cancelledRevenueMinor: number;
  readonly netRevenueMinor: number;
  readonly tenantCount: number;
}
