// RESPONSIBILITY: Local TypeScript wire, filter, and raw SQL row interfaces for analytics-reports-cancellations (Rule 4).
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController (matches CancellationsRecordSchema 1:1).

/** Wire item matching frontend CancellationsRecordSchema 1:1. */
export interface CancellationsRecordWire {
  readonly id: string;
  readonly gymName: string;
  readonly ownerName: string;
  readonly plan: string;
  readonly cancelledAt: string;
  readonly reason: string;
  readonly mrr: number;
  readonly daysActive: number;
}

/** Raw SQL row joined read-only across subscriptions, gyms, plans, and lifecycle events. */
export interface RawCancellationReportRow {
  readonly id: string;
  readonly gym_name: string | null;
  readonly owner_name: string | null;
  readonly plan_name: string | null;
  readonly plan_label: string | null;
  readonly cancelled_at: Date | string;
  readonly reason: string | null;
  readonly mrr_minor: string;
  readonly days_active: number | string;
}

/** Normalized filter input passed to ReadRepository. */
export interface CancellationReportFilter {
  readonly rangeStart: Date;
  readonly rangeEnd: Date;
  readonly search?: string;
  readonly plan?: string;
}
