// RESPONSIBILITY: Explicit host composition registry of ALL MASTER_DB TypeORM entities (zero core/infra -> feature coupling).
// FLOW: AppModule constructor & scripts/run-migrations.ts -> registers entities with DatabaseConfig.

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsLogEntity } from '@/core/entities/events-log.entity';
import { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';
import { IdempotencyKeyEntity } from '@/core/entities/idempotency-key.entity';

import { AuthUserTenantMembershipEntity } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-user-tenant-membership.entity';
import { AuthUserEntity } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-user.entity';
import { AuthPasswordResetChallengeEntity } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-repositories/auth-password-reset-challenge.entity';
import { AuthDeviceSessionEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-device-session.entity';
import { AuthPushDeviceEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-push-device.entity';
import { AuthRefreshTokenEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-refresh-token.entity';
import { PublicLandingBookingEntity } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking.entity';
import { PublicLandingContactEntity } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact.entity';
import { PlatformSuperadminProfileEntity } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-repositories/platform-superadmin-profile.entity';
import { PlatformAffiliateEntity } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/platform-affiliate.entity';
import { PlatformAffiliatePayoutEntity } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-repositories/platform-affiliate-payout.entity';
import { PlatformSaasCouponRedemptionEntity } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/platform-saas-coupon-redemption.entity';
import { PlatformSaasCouponEntity } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/platform-saas-coupon.entity';
import { PlatformSaasInvoiceEntity } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/platform-saas-invoice.entity';
import { PlatformSaasSubscriptionEntity } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/platform-saas-subscription.entity';
import { PlatformSaasPlanUpgradeRequestEntity } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/platform-saas-plan-upgrade-request.entity';
import { PlatformSaasPlanEntity } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/platform-saas-plan.entity';
import { PlatformUsageMeterEntity } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-repositories/platform-usage-meter.entity';
import { PlatformBroadcastDeliveryEntity } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/platform-broadcast-delivery.entity';
import { PlatformBroadcastEntity } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/platform-broadcast.entity';
import { PlatformMessageEntity } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-repositories/platform-message.entity';
import { PlatformNotificationEntity } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/platform-notification.entity';
import { PlatformGymLifecycleEventEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym-lifecycle-event.entity';
import { PlatformGymEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym.entity';
import { PlatformFeatureFlagEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/platform-feature-flag.entity';
import { PlatformIntegrationApiKeyEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/platform-integration-api-key.entity';
import { PlatformIntegrationEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/platform-integration.entity';
import { PlatformReleaseNoteEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-repositories/platform-release-note.entity';
import { PlatformSettingEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-repositories/platform-setting.entity';
import { PlatformCustomDomainEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-repositories/platform-custom-domain.entity';
import { PlatformSupportTicketMessageEntity } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/platform-support-ticket-message.entity';
import { PlatformSupportTicketEntity } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/platform-support-ticket.entity';
import { PlatformBackupRestoreRunEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/platform-backup-restore-run.entity';
import { PlatformBackupScheduleEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/platform-backup-schedule.entity';
import { PlatformBackupEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/platform-backup.entity';
import { PlatformTenantMigrationRunEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/platform-tenant-migration-run.entity';
import { PlatformPermissionEntity } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/platform-permission.entity';
import { PlatformRolePermissionEntity } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/platform-role-permission.entity';
import { PlatformRoleEntity } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/platform-role.entity';
import { PlatformTeamAlertPreferenceEntity } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/platform-team-alert-preference.entity';

/** Authoritative MASTER_DB entity list (4 core + 40 domain = 44 total tables). */
export const MASTER_HOST_ENTITIES = [
  EventsOutboxEntity,
  IdempotencyKeyEntity,
  AuditLogEntity,
  EventsLogEntity,
  PublicLandingBookingEntity,
  PublicLandingContactEntity,
  AuthUserEntity,
  AuthUserTenantMembershipEntity,
  AuthDeviceSessionEntity,
  AuthRefreshTokenEntity,
  AuthPushDeviceEntity,
  AuthPasswordResetChallengeEntity,
  PlatformSuperadminProfileEntity,
  PlatformGymEntity,
  PlatformGymLifecycleEventEntity,
  PlatformRoleEntity,
  PlatformPermissionEntity,
  PlatformRolePermissionEntity,
  PlatformTeamAlertPreferenceEntity,
  PlatformSaasPlanEntity,
  PlatformSaasPlanUpgradeRequestEntity,
  PlatformSaasSubscriptionEntity,
  PlatformSaasInvoiceEntity,
  PlatformSaasCouponEntity,
  PlatformSaasCouponRedemptionEntity,
  PlatformUsageMeterEntity,
  PlatformAffiliateEntity,
  PlatformAffiliatePayoutEntity,
  PlatformBroadcastEntity,
  PlatformBroadcastDeliveryEntity,
  PlatformMessageEntity,
  PlatformNotificationEntity,
  PlatformFeatureFlagEntity,
  PlatformIntegrationEntity,
  PlatformIntegrationApiKeyEntity,
  PlatformReleaseNoteEntity,
  PlatformSettingEntity,
  PlatformCustomDomainEntity,
  PlatformSupportTicketEntity,
  PlatformSupportTicketMessageEntity,
  PlatformBackupScheduleEntity,
  PlatformBackupEntity,
  PlatformBackupRestoreRunEntity,
  PlatformTenantMigrationRunEntity,
] as const;
