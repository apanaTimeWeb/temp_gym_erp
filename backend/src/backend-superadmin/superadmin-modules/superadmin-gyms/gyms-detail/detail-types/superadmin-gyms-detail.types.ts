// RESPONSIBILITY: Defines raw SQL row types and wire contracts matching SuperadminGymDetailDataSchema 1:1 (Rules 89, 115).
// FLOW: ReadRepo -> Domain/Mapper -> Orchestrator -> QueryController -> ApiSuccess<SuperadminGymDetailPayload>.

/** Single tab label literal. */
export type SuperadminGymDetailTab =
  'Overview' | 'Subscription' | 'Billing' | 'Usage' | 'Health' | 'Activity' | 'Support';

/** Canonical gym detail status enum matching FE SuperadminGymDetailStatusSchema. */
export type SuperadminGymDetailStatus = 'ACTIVE' | 'SUSPENDED' | 'TRIAL' | 'EXPIRED' | 'CANCELLED';

/** Raw SQL row returned from MASTER_DB.platform_gyms (never selects aadhaar_encrypted). */
export interface RawGymDetailRow {
  readonly id: string;
  readonly gym_name: string;
  readonly access_status: string;
  readonly subscription_state: string;
  readonly owner_name: string;
  readonly owner_email: string;
  readonly phone: string;
  readonly created_at: Date | string;
  readonly address: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly postal_code: string | null;
  readonly gst_number: string | null;
  readonly trial_ends_at: Date | string | null;
  readonly member_count: number;
  readonly monthly_revenue_minor: number | string;
  readonly currency: string;
  readonly plan_label: string;
  readonly schema_version: string;
}

/** Raw SQL row returned from MASTER_DB.platform_gym_lifecycle_events. */
export interface RawGymActivityRow {
  readonly event_type: string;
  readonly to_value: string;
  readonly created_at: Date | string;
}

/** Latest active/prioritized subscription joined with SaaS plan quotas. */
export interface RawGymSubscriptionRow {
  readonly plan_name: string;
  readonly billing_cycle: string;
  readonly starts_at: Date | string;
  readonly expires_at: Date | string;
  readonly monthly_amount_minor: string;
  readonly currency: string;
  readonly member_limit: number;
  readonly max_staff: number;
  readonly db_limit_gb: string | null;
  readonly binary_limit_gb: string | null;
}

/** Single-row invoice failure & discount summary for one gym. */
export interface RawGymBillingSummaryRow {
  readonly failed_payments: number;
  readonly has_discount: boolean;
  readonly next_due_at: Date | string | null;
}

/** Latest point-in-time usage meter reading per metric_key. */
export interface RawGymUsageMeterRow {
  readonly metric_key: string;
  readonly metric_value: string;
}

/** Single-row support ticket summary for one gym. */
export interface RawGymSupportSummaryRow {
  readonly open_tickets: number;
  readonly avg_response_hours: string;
}

/** Full fan-out-free aggregate bundle fetched for one gym overview. */
export interface GymDetailAggregateBundle {
  readonly gym: RawGymDetailRow | null;
  readonly activities: RawGymActivityRow[];
  readonly subscription: RawGymSubscriptionRow | null;
  readonly billing: RawGymBillingSummaryRow;
  readonly usageMeters: RawGymUsageMeterRow[];
  readonly support: RawGymSupportSummaryRow;
}

/** Wire payload strictly matching frontend SuperadminGymDetailDataSchema. */
export interface SuperadminGymDetailPayload {
  readonly gymId: string;
  readonly gymName: string;
  readonly status: SuperadminGymDetailStatus;
  readonly ownerName: string;
  readonly adminEmail: string;
  readonly phone: string;
  readonly createdAt: string;
  readonly address?: string;
  readonly city: string;
  readonly state: string;
  readonly postalCode?: string;
  readonly gstin?: string;
  readonly trialEndsAt?: string;
  readonly memberCount: number;
  readonly monthlyRevenue: number;
  readonly currency: string;
  readonly plan: string;
  readonly databaseVersion: string;
  readonly tabs: readonly SuperadminGymDetailTab[];
  readonly health: {
    readonly score: number;
    readonly loginTrend: number;
    readonly memberTrend: number;
    readonly paymentFailures: number;
    readonly openTickets: number;
  };
  readonly usage: readonly { label: string; used: number; limit: number; percent: number }[];
  readonly billing: {
    readonly monthlyIncome: number;
    readonly nextPayment: string;
    readonly failedPayments: number;
    readonly discount: string;
    readonly currency: string;
  };
  readonly support: {
    readonly openTickets: number;
    readonly averageResponseHours: number;
    readonly satisfaction: number;
  };
  readonly activity: readonly { date: string; event: string }[];
  readonly subscription: {
    readonly plan: string;
    readonly started: string;
    readonly renewal: string;
    readonly monthlyIncome: number;
    readonly currency: string;
  };
}
