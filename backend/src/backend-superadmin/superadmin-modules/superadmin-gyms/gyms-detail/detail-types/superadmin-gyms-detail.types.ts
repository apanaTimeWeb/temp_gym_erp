// RESPONSIBILITY: Defines TypeScript contracts matching SuperadminGymDetailDataSchema 1:1 (Rule 115).
// FLOW: ReadRepo -> Mapper -> Orchestrator -> QueryController -> ApiSuccess<SuperadminGymDetailPayload>.

/** Single tab label literal. */
export type SuperadminGymDetailTab =
  'Overview' | 'Subscription' | 'Billing' | 'Usage' | 'Health' | 'Activity' | 'Support';

/** Raw SQL row returned by gyms-detail read query against MASTER_DB.platform_gyms. */
export interface RawGymDetailRow {
  readonly id: string;
  readonly gym_name: string;
  readonly access_status: string;
  readonly subscription_state: string;
  readonly owner_name: string;
  readonly owner_email: string;
  readonly phone: string;
  readonly created_at: Date;
  readonly address: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly postal_code: string | null;
  readonly gst_number: string | null;
  readonly trial_ends_at: Date | null;
  readonly member_count: number;
  readonly monthly_revenue_minor: number;
  readonly currency: string;
  readonly plan_label: string;
  readonly schema_version: string;
}

/** Raw SQL row returned from MASTER_DB.platform_gym_lifecycle_events. */
export interface RawGymActivityRow {
  readonly event_type: string;
  readonly to_value: string;
  readonly created_at: Date;
}

/** Wire payload strictly matching frontend SuperadminGymDetailDataSchema. */
export interface SuperadminGymDetailPayload {
  readonly gymId: string;
  readonly gymName: string;
  readonly status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL' | 'EXPIRED' | 'CANCELLED';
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
