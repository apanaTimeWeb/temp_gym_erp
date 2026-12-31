// RESPONSIBILITY: Owns enums, state-machine transitions, events, and error codes for gyms-directory (Rules 39, 50, 64, 95).
// FLOW: Entities, DTOs, mappers, orchestrators, and migrations -> local gyms-directory constants.

import { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';

/** Access axis separating login/workspace access from billing state. */
export enum GymAccessStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

/** Subscription billing lifecycle axis matching SuperadminGymsDirectoryTenantTypes. */
export enum GymSubscriptionState {
  TRIAL = 'TRIAL',
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

/** Supported SaaS billing cycles. */
export enum GymBillingCycle {
  MONTHLY = 'MONTHLY',
  ANNUAL = 'ANNUAL',
}

/** Validated forward transitions enforcing Rule 39 tenant DB provisioning state machine. */
export const ALLOWED_PROVISIONING_TRANSITIONS: Readonly<
  Record<TenantDbLifecycleStatus, readonly TenantDbLifecycleStatus[]>
> = {
  [TenantDbLifecycleStatus.REQUESTED]: [TenantDbLifecycleStatus.PROVISIONING],
  [TenantDbLifecycleStatus.PROVISIONING]: [
    TenantDbLifecycleStatus.MIGRATING,
    TenantDbLifecycleStatus.PROVISIONING_FAILED,
  ],
  [TenantDbLifecycleStatus.MIGRATING]: [
    TenantDbLifecycleStatus.VERIFYING,
    TenantDbLifecycleStatus.MIGRATION_FAILED,
  ],
  [TenantDbLifecycleStatus.VERIFYING]: [
    TenantDbLifecycleStatus.ACTIVE,
    TenantDbLifecycleStatus.MIGRATION_FAILED,
  ],
  [TenantDbLifecycleStatus.PROVISIONING_FAILED]: [TenantDbLifecycleStatus.PROVISIONING],
  [TenantDbLifecycleStatus.MIGRATION_FAILED]: [TenantDbLifecycleStatus.MIGRATING],
  [TenantDbLifecycleStatus.ACTIVE]: [
    TenantDbLifecycleStatus.SUSPENDED,
    TenantDbLifecycleStatus.DELETION_PENDING,
  ],
  [TenantDbLifecycleStatus.SUSPENDED]: [
    TenantDbLifecycleStatus.ACTIVE,
    TenantDbLifecycleStatus.DELETION_PENDING,
  ],
  [TenantDbLifecycleStatus.DELETION_PENDING]: [],
};

/** Safe allowlist preventing SQL/DB-name injection for tenant database identifiers (Rule 39 & Rule 92). */
export const TENANT_DB_IDENTIFIER_PATTERN = /^[a-z][a-z0-9_]{2,62}$/;

/** Sort field allowlist preventing SQL order-by injection (Rule 7). */
export const GYM_SORT_COLUMN_MAP: Readonly<Record<string, string>> = {
  createdAt: 'g."created_at"',
  gymName: 'g."gym_name"',
  accessStatus: 'g."access_status"',
  subscriptionState: 'g."subscription_state"',
  memberCount: 'g."member_count"',
  monthlyRevenue: 'g."monthly_revenue_minor"',
};

/** Bounded lookup ceiling for dropdown plans endpoint. */
export const GYM_DIRECTORY_LIMITS = Object.freeze({
  MAX_PLANS_LIST: 100,
} as const);

/** Local durable event names aggregated into src/core/event-registry.constants.ts (Rule 50). */
export const SUPERADMIN_GYMS_EVENTS = {
  CREATED: 'SUPERADMIN.GYM.CREATED',
  UPDATED: 'SUPERADMIN.GYM.UPDATED',
  STATUS_CHANGED: 'SUPERADMIN.GYM.STATUS_CHANGED',
  PROVISION_TRANSITIONED: 'SUPERADMIN.GYM.PROVISION_TRANSITIONED',
  DELETED: 'SUPERADMIN.GYM.DELETED',
  OWNER_EMAIL_REQUESTED: 'SUPERADMIN.GYM.OWNER_EMAIL_REQUESTED',
  IMPERSONATION_REQUESTED: 'SUPERADMIN.GYM.IMPERSONATION_REQUESTED',
} as const;

/** Local error codes following 3-part DOMAIN.ENTITY.REASON convention (Rule 64). */
export const SUPERADMIN_GYMS_ERROR_CODES = {
  UNAUTHENTICATED: 'SUPERADMIN.GYM.UNAUTHENTICATED',
  NOT_FOUND: 'SUPERADMIN.GYM.NOT_FOUND',
  DUPLICATE_IDENTIFIER: 'SUPERADMIN.GYM.DUPLICATE_IDENTIFIER',
  INVALID_TRANSITION: 'SUPERADMIN.GYM.INVALID_PROVISION_TRANSITION',
  INVALID_DB_NAME: 'SUPERADMIN.GYM.INVALID_DB_NAME',
  ADMIN_NOT_FOUND: 'SUPERADMIN.GYM.ADMIN_NOT_FOUND',
  IMPERSONATION_SESSION_EXPIRED: 'SUPERADMIN.GYM.IMPERSONATION_EXPIRED',
} as const;

/** Short-lived ghost-login impersonation TTL (15 minutes, non-renewable). */
export const SUPERADMIN_IMPERSONATION_TTL_SECONDS = 15 * 60;
