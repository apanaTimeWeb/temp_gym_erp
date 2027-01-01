// RESPONSIBILITY: TypeScript wire, query filter, raw SQL, and idempotency types for white-labeling-settings (Rule 67).
// FLOW: ReadRepo/WriteRepo -> Domain -> Mapper -> Controllers.

/** FE wire domain verification status values matching WhiteLabelDomainSchema. */
export type WhiteLabelWireStatus = 'pending' | 'active' | 'failed';

/** FE wire SSL certificate status values matching WhiteLabelDomainSchema. */
export type WhiteLabelWireSslStatus = 'pending' | 'issued' | 'failed';

/** Query status filter matching FE SuperadminPlatformConfigurationWhiteLabelingStatusFilter. */
export type WhiteLabelStatusFilter = 'all' | WhiteLabelWireStatus;

/** Exact wire payload matching FE WhiteLabelDomainSchema. */
export interface WhiteLabelDomainWire {
  readonly id: string;
  readonly gymId: string;
  readonly gymName: string;
  readonly domain: string;
  readonly status: WhiteLabelWireStatus;
  readonly sslStatus: WhiteLabelWireSslStatus;
  readonly logoUrl?: string;
  readonly primaryColor?: string;
  readonly createdAt: string;
}

/** Raw SQL row joining MASTER_DB.platform_custom_domains + read-only platform_gyms.gym_name. */
export interface RawCustomDomainRow {
  readonly id: string;
  readonly gym_id: string;
  readonly gym_name: string;
  readonly domain: string;
  readonly status: string;
  readonly ssl_status: string;
  readonly logo_url: string | null;
  readonly primary_color: string | null;
  readonly verified_at: Date | string | null;
  readonly created_at: Date | string;
}

/** Result returned by durable idempotent status mutation. */
export interface IdempotentWhiteLabelResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
