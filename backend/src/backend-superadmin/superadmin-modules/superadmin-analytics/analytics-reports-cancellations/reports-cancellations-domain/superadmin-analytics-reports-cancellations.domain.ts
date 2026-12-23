// RESPONSIBILITY: Pure framework-free domain model for tenant cancellation report records (Rule 89).
// FLOW: Mapper converts RawCancellationReportRow -> CancellationReportDomainModel -> wire DTO.

/** Pure cancellation event snapshot isolating churn ledger from ORM/Express. */
export interface CancellationReportDomainModel {
  readonly id: string;
  readonly gymName: string;
  readonly ownerName: string;
  readonly plan: string;
  readonly cancelledDate: string;
  readonly reason: string;
  readonly mrrMinor: number;
  readonly daysActive: number;
}
