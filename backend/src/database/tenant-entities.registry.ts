// RESPONSIBILITY: Explicit host composition registry of ALL TENANT_DB TypeORM entities (zero core/infra -> feature coupling).
// FLOW: AppModule constructor -> registers TENANT_DB entities with DatabaseConfig.

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsLogEntity } from '@/core/entities/events-log.entity';
import { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';
import { IdempotencyKeyEntity } from '@/core/entities/idempotency-key.entity';

import { AttendanceRecordEntity } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/attendance-record.entity';
import { CouponRedemptionEntity } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon-redemption.entity';
import { CouponEntity } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';
import { MembershipPlanEntity } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/membership-plan.entity';
import { TenantPaymentMethodEntity } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/tenant-payment-method.entity';
import { AnnouncementEntity } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';
import { NotificationEntity } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/notification.entity';
import { CampaignRecipientEntity } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/campaign-recipient.entity';
import { CampaignTemplateEntity } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/campaign-template.entity';
import { CampaignEntity } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/campaign.entity';
import { DataExportRequestEntity } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/data-export-request.entity';
import { ExpenseEntity } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-repositories/expense.entity';
import { PaymentRefundEntity } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/payment-refund.entity';
import { PaymentEntity } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/payment.entity';
import { PayoutEntity } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/payout.entity';
import { PayrollEntity } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';
import { SalaryAdvanceEntity } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/salary-advance.entity';
import { StaffDueEntity } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/staff-due.entity';
import { LedgerAccountEntity } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/ledger-account.entity';
import { LedgerEntryEntity } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/ledger-entry.entity';
import { BranchEntity } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/branch.entity';
import { GymHealthAlertEntity } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/gym-health-alert.entity';
import { BranchStaffEntity } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/branch-staff.entity';
import { StaffEntity } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';
import { MemberBlacklistEntryEntity } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';
import { MemberEntity } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/member.entity';
import { ReferralSourceEntity } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-repositories/referral-source.entity';
import { TenantRolePermissionOverrideEntity } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/tenant-role-permission-override.entity';
import { TenantSettingEntity } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/tenant-setting.entity';

/** Authoritative TENANT_DB entity list (4 core + 29 admin = 33 tables so far; manager & trainer append in E3-E4). */
export const TENANT_HOST_ENTITIES = [
  EventsOutboxEntity,
  IdempotencyKeyEntity,
  AuditLogEntity,
  EventsLogEntity,
  BranchEntity,
  TenantSettingEntity,
  TenantRolePermissionOverrideEntity,
  StaffEntity,
  BranchStaffEntity,
  MemberEntity,
  MemberBlacklistEntryEntity,
  MembershipPlanEntity,
  CouponEntity,
  CouponRedemptionEntity,
  TenantPaymentMethodEntity,
  AttendanceRecordEntity,
  LedgerAccountEntity,
  LedgerEntryEntity,
  PaymentEntity,
  PaymentRefundEntity,
  ExpenseEntity,
  PayoutEntity,
  PayrollEntity,
  SalaryAdvanceEntity,
  StaffDueEntity,
  ReferralSourceEntity,
  AnnouncementEntity,
  NotificationEntity,
  CampaignTemplateEntity,
  CampaignEntity,
  CampaignRecipientEntity,
  DataExportRequestEntity,
  GymHealthAlertEntity,
] as const;
