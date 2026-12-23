// RESPONSIBILITY: Authoritative TypeORM entity for MASTER_DB.platform_gyms (Rules 39, 39A, 53, 58, 60, 95, 100, 115).
// FLOW: gyms-directory repositories -> PlatformGymEntity -> MASTER_DB.platform_gyms.

import { Column, Entity } from 'typeorm';

import { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';
import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import {
  GymAccessStatus,
  GymBillingCycle,
  GymSubscriptionState,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';

/** Central tenant registry table in MASTER_DB (3 explicit status axes + Rule 53 encrypted PII). */
@Entity({ name: 'platform_gyms' })
export class PlatformGymEntity extends BaseMasterEntity {
  @Column({ name: 'code', type: 'varchar', length: 32, comment: 'Unique gym code' })
  code!: string;

  @Column({ name: 'slug', type: 'varchar', length: 64, comment: 'Active unique tenant slug' })
  slug!: string;

  @Column({ name: 'gym_name', type: 'varchar', length: 120, comment: 'Gym display name' })
  gymName!: string;

  @Column({ name: 'db_name', type: 'varchar', length: 63, comment: 'Tenant PostgreSQL DB name' })
  dbName!: string;

  @Column({ name: 'schema_version', type: 'varchar', length: 32, default: 'v1.0.0' })
  schemaVersion!: string;

  @Column({ name: 'owner_name', type: 'varchar', length: 120, comment: 'Owner full name' })
  ownerName!: string;

  @Column({ name: 'owner_email', type: 'varchar', length: 254, comment: 'Normalized owner email' })
  ownerEmail!: string;

  @Column({ name: 'phone', type: 'varchar', length: 20, comment: 'Normalized owner phone' })
  phone!: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO-4217' })
  currency!: string;

  @Column({ name: 'timezone', type: 'varchar', length: 64, default: 'Asia/Kolkata' })
  timezone!: string;

  @Column({
    name: 'billing_cycle',
    type: 'enum',
    enum: GymBillingCycle,
    enumName: 'platform_gyms_billing_cycle_enum',
    default: GymBillingCycle.MONTHLY,
  })
  billingCycle!: GymBillingCycle;

  @Column({
    name: 'access_status',
    type: 'enum',
    enum: GymAccessStatus,
    enumName: 'platform_gyms_access_status_enum',
    default: GymAccessStatus.ACTIVE,
  })
  accessStatus!: GymAccessStatus;

  @Column({
    name: 'subscription_state',
    type: 'enum',
    enum: GymSubscriptionState,
    enumName: 'platform_gyms_subscription_state_enum',
    default: GymSubscriptionState.TRIAL,
  })
  subscriptionState!: GymSubscriptionState;

  @Column({
    name: 'provisioning_status',
    type: 'enum',
    enum: TenantDbLifecycleStatus,
    enumName: 'platform_gyms_provisioning_status_enum',
    default: TenantDbLifecycleStatus.REQUESTED,
  })
  provisioningStatus!: TenantDbLifecycleStatus;

  @Column({ name: 'plan_label', type: 'varchar', length: 60, default: 'TRIAL' })
  planLabel!: string;

  @Column({ name: 'member_count', type: 'integer', default: 0, comment: 'Cached member count' })
  memberCount!: number;

  @Column({ name: 'monthly_revenue_minor', type: 'integer', default: 0, comment: 'Minor units' })
  monthlyRevenueMinor!: number;

  @Column({ name: 'city', type: 'varchar', length: 120, nullable: true, comment: 'Gym city' })
  city!: string | null;

  @Column({ name: 'state', type: 'varchar', length: 120, nullable: true, comment: 'Gym state' })
  state!: string | null;

  @Column({ name: 'address', type: 'varchar', length: 300, nullable: true, comment: 'Address' })
  address!: string | null;

  @Column({ name: 'postal_code', type: 'varchar', length: 20, nullable: true, comment: 'ZIP' })
  postalCode!: string | null;

  @Column({ name: 'gst_number', type: 'varchar', length: 32, nullable: true, comment: 'GSTIN' })
  gstNumber!: string | null;

  @Column({ name: 'aadhaar_encrypted', type: 'text', nullable: true, comment: 'AES-256-GCM PII' })
  aadhaarEncrypted!: string | null;

  @Column({ name: 'trial_ends_at', type: 'timestamptz', nullable: true, comment: 'Trial end UTC' })
  trialEndsAt!: Date | null;
}
