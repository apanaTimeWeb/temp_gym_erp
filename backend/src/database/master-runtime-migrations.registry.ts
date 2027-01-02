// RESPONSIBILITY: Explicit chronological ordered host registry for ALL MASTER_DB migrations (Rule 24A).
// FLOW: Host composition layer (AppModule & scripts/run-migrations.ts) -> aggregates pure core + all MASTER_DB feature migrations.

import { MASTER_RUNTIME_MIGRATIONS as CORE_MASTER_MIGRATIONS } from '@/core/database/master-runtime-migrations.registry';

import { AuthLoginCreateUsersAndMemberships1766477020000 } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-migrations/1766477020000-AuthLogin-CreateUsersAndMemberships';
import { AuthLoginAddMemberRole1766502000000 } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-migrations/1766502000000-AuthLogin-AddMemberRole';
import { AuthPasswordResetCreateChallengesTable1766503000000 } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-migrations/1766503000000-AuthPasswordReset-CreateChallengesTable';
import { AuthSessionCreateSessionTables1766477080000 } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-migrations/1766477080000-AuthSession-CreateSessionTables';
import { AuthSessionAddActiveContextColumns1766500000000 } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-migrations/1766500000000-AuthSession-AddActiveContextColumns';
import { PublicLandingBookingCreateTable1766476900000 } from '@/backend-public/public-modules/public-landing/landing-booking/booking-migrations/1766476900000-PublicLandingBooking-CreateTable';
import { PublicLandingContactCreateTable1766476960000 } from '@/backend-public/public-modules/public-landing/landing-contact/contact-migrations/1766476960000-PublicLandingContact-CreateTable';
import { SuperadminAccountProfileCreateProfileTable1766478280000 } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-migrations/1766478280000-SuperadminAccountProfile-CreateProfileTable';
import { SuperadminAffiliatesCreateAffiliatesTable1766477500000 } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-migrations/1766477500000-SuperadminAffiliates-CreateAffiliatesTable';
import { SuperadminAffiliatesAddMissingFieldsAndInactiveStatus1766478340000 } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-migrations/1766478340000-SuperadminAffiliates-AddMissingFieldsAndInactiveStatus';
import { SuperadminAffiliatePayoutsCreatePayoutsTable1766477560000 } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-migrations/1766477560000-SuperadminAffiliatePayouts-CreatePayoutsTable';
import { SuperadminAffiliatePayoutsUpgradeBigintAndAddMethodColumn1766478400000 } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-migrations/1766478400000-SuperadminAffiliatePayouts-UpgradeBigintAndAddMethodColumn';
import { SuperadminBillingCouponsCreateCouponsTable1766477380000 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-migrations/1766477380000-SuperadminBillingCoupons-CreateCouponsTable';
import { SuperadminBillingCouponsCreateCouponRedemptionsTable1766478460000 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-migrations/1766478460000-SuperadminBillingCoupons-CreateCouponRedemptionsTable';
import { SuperadminBillingInvoicesCreateSubsAndInvoices1766477320000 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-migrations/1766477320000-SuperadminBillingInvoices-CreateSubsAndInvoices';
import { SuperadminBillingInvoicesAddPaymentAndRecoveryColumns1766478520000 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-migrations/1766478520000-SuperadminBillingInvoices-AddPaymentAndRecoveryColumns';
import { SuperadminBillingInvoicesAddActiveSubAndInvoiceRefUniqueIndexes1766499060000 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-migrations/1766499060000-SuperadminBillingInvoices-AddActiveSubAndInvoiceRefUniqueIndexes';
import { SuperadminBillingPlansCreatePlansAndUpgrades1766477260000 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-migrations/1766477260000-SuperadminBillingPlans-CreatePlansAndUpgrades';
import { SuperadminBillingPlansAddCatalogColumns1766478580000 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-migrations/1766478580000-SuperadminBillingPlans-AddCatalogColumns';
import { SuperadminBillingPlansAddUniqueActivePlanName1766499120000 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-migrations/1766499120000-SuperadminBillingPlans-AddUniqueActivePlanName';
import { SuperadminBillingUsageCreateUsageMetersTable1766477440000 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-migrations/1766477440000-SuperadminBillingUsage-CreateUsageMetersTable';
import { SuperadminBroadcastsCreateBroadcastTables1766477620000 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-migrations/1766477620000-SuperadminBroadcasts-CreateBroadcastTables';
import { SuperadminBroadcastsAddCampaignMetadataColumns1766478640000 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-migrations/1766478640000-SuperadminBroadcasts-AddCampaignMetadataColumns';
import { SuperadminMessagesCreateMessagesTable1766477680000 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-migrations/1766477680000-SuperadminMessages-CreateMessagesTable';
import { SuperadminMessagesAddChannelStatusAndSubjectColumns1766478700000 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-migrations/1766478700000-SuperadminMessages-AddChannelStatusAndSubjectColumns';
import { SuperadminNotificationsCreateNotificationsTable1766477740000 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-migrations/1766477740000-SuperadminNotifications-CreateNotificationsTable';
import { SuperadminNotificationsAddTypeColumn1766478760000 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-migrations/1766478760000-SuperadminNotifications-AddTypeColumn';
import { SuperadminGymsDirectoryCreatePlatformGymsTables1766477140000 } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-migrations/1766477140000-SuperadminGymsDirectory-CreatePlatformGymsTables';
import { SuperadminGymsDirectoryCreateImpersonationSessionsTable1766499000000 } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-migrations/1766499000000-SuperadminGymsDirectory-CreateImpersonationSessionsTable';
import { SuperadminFeaturesCreateFeatureFlagsTable1766477800000 } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-migrations/1766477800000-SuperadminFeatures-CreateFeatureFlagsTable';
import { SuperadminIntegrationsCreateIntegrationTables1766477860000 } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-migrations/1766477860000-SuperadminIntegrations-CreateIntegrationTables';
import { SuperadminIntegrationsAddTenantScopesAndUsageColumns1766478820000 } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-migrations/1766478820000-SuperadminIntegrations-AddTenantScopesAndUsageColumns';
import { SuperadminReleaseNotesCreateReleaseNotesTable1766477920000 } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-migrations/1766477920000-SuperadminReleaseNotes-CreateReleaseNotesTable';
import { SuperadminSettingsCreatePlatformSettingsTable1766477980000 } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-migrations/1766477980000-SuperadminSettings-CreatePlatformSettingsTable';
import { SuperadminSettingsAddMetadataAndEncryptionColumns1766478880000 } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-migrations/1766478880000-SuperadminSettings-AddMetadataAndEncryptionColumns';
import { SuperadminWhiteLabelCreateCustomDomainsTable1766478040000 } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-migrations/1766478040000-SuperadminWhiteLabel-CreateCustomDomainsTable';
import { SuperadminWhiteLabelAddSslAndBrandingColumns1766478940000 } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-migrations/1766478940000-SuperadminWhiteLabel-AddSslAndBrandingColumns';
import { SuperadminSupportCreateSupportTicketsTable1766478100000 } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-migrations/1766478100000-SuperadminSupport-CreateSupportTicketsTable';
import { SuperadminSupportAddMessagesAndSlaColumns1766479000000 } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-migrations/1766479000000-SuperadminSupport-AddMessagesAndSlaColumns';
import { SuperadminBackupsCreateBackupTables1766478160000 } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-migrations/1766478160000-SuperadminBackups-CreateBackupTables';
import { SuperadminBackupsAddRestoreRunsAndArtifactMetadata1766479060000 } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-migrations/1766479060000-SuperadminBackups-AddRestoreRunsAndArtifactMetadata';
import { SuperadminOpsMigrationsCreateMigrationRunsTable1766478220000 } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-migrations/1766478220000-SuperadminOpsMigrations-CreateMigrationRunsTable';
import { SuperadminTeamCreateRbacAndAlertTables1766477200000 } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-migrations/1766477200000-SuperadminTeam-CreateRbacAndAlertTables';

/**
 * Authoritative host-level ordered MASTER_DB migrations registry (42 migrations total; ZERO globs — Rule 24A).
 */
export const MASTER_RUNTIME_MIGRATIONS = [
  ...CORE_MASTER_MIGRATIONS,
  PublicLandingBookingCreateTable1766476900000,
  PublicLandingContactCreateTable1766476960000,
  AuthLoginCreateUsersAndMemberships1766477020000,
  AuthSessionCreateSessionTables1766477080000,
  SuperadminGymsDirectoryCreatePlatformGymsTables1766477140000,
  SuperadminTeamCreateRbacAndAlertTables1766477200000,
  SuperadminBillingPlansCreatePlansAndUpgrades1766477260000,
  SuperadminBillingInvoicesCreateSubsAndInvoices1766477320000,
  SuperadminBillingCouponsCreateCouponsTable1766477380000,
  SuperadminBillingUsageCreateUsageMetersTable1766477440000,
  SuperadminAffiliatesCreateAffiliatesTable1766477500000,
  SuperadminAffiliatePayoutsCreatePayoutsTable1766477560000,
  SuperadminBroadcastsCreateBroadcastTables1766477620000,
  SuperadminMessagesCreateMessagesTable1766477680000,
  SuperadminNotificationsCreateNotificationsTable1766477740000,
  SuperadminFeaturesCreateFeatureFlagsTable1766477800000,
  SuperadminIntegrationsCreateIntegrationTables1766477860000,
  SuperadminReleaseNotesCreateReleaseNotesTable1766477920000,
  SuperadminSettingsCreatePlatformSettingsTable1766477980000,
  SuperadminWhiteLabelCreateCustomDomainsTable1766478040000,
  SuperadminSupportCreateSupportTicketsTable1766478100000,
  SuperadminBackupsCreateBackupTables1766478160000,
  SuperadminOpsMigrationsCreateMigrationRunsTable1766478220000,
  SuperadminAccountProfileCreateProfileTable1766478280000,
  SuperadminAffiliatesAddMissingFieldsAndInactiveStatus1766478340000,
  SuperadminAffiliatePayoutsUpgradeBigintAndAddMethodColumn1766478400000,
  SuperadminBillingCouponsCreateCouponRedemptionsTable1766478460000,
  SuperadminBillingInvoicesAddPaymentAndRecoveryColumns1766478520000,
  SuperadminBillingPlansAddCatalogColumns1766478580000,
  SuperadminBroadcastsAddCampaignMetadataColumns1766478640000,
  SuperadminMessagesAddChannelStatusAndSubjectColumns1766478700000,
  SuperadminNotificationsAddTypeColumn1766478760000,
  SuperadminIntegrationsAddTenantScopesAndUsageColumns1766478820000,
  SuperadminSettingsAddMetadataAndEncryptionColumns1766478880000,
  SuperadminWhiteLabelAddSslAndBrandingColumns1766478940000,
  SuperadminSupportAddMessagesAndSlaColumns1766479000000,
  SuperadminBackupsAddRestoreRunsAndArtifactMetadata1766479060000,
  SuperadminGymsDirectoryCreateImpersonationSessionsTable1766499000000,
  SuperadminBillingInvoicesAddActiveSubAndInvoiceRefUniqueIndexes1766499060000,
  SuperadminBillingPlansAddUniqueActivePlanName1766499120000,
  AuthSessionAddActiveContextColumns1766500000000,
  AuthLoginAddMemberRole1766502000000,
  AuthPasswordResetCreateChallengesTable1766503000000,
] as const;
