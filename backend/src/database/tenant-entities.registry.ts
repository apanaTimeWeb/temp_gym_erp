// RESPONSIBILITY: Explicit host composition registry of ALL TENANT_DB TypeORM entities (zero core/infra -> feature coupling).
// FLOW: AppModule constructor -> registers all 63 TENANT_DB entities with DatabaseConfig.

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
import { EquipmentEntity } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/equipment.entity';
import { GymHealthAlertEntity } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/gym-health-alert.entity';
import { BranchStaffEntity } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/branch-staff.entity';
import { StaffRatingEntity } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff-rating.entity';
import { StaffEntity } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';
import { MemberBlacklistEntryEntity } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';
import { MemberEntity } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/member.entity';
import { ReferralSourceEntity } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-repositories/referral-source.entity';
import { TenantRolePermissionOverrideEntity } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/tenant-role-permission-override.entity';
import { TenantStaffPermissionOverrideEntity } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/tenant-staff-permission-override.entity';
import { TenantSettingEntity } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/tenant-setting.entity';
import { CommunicationAutomationEntity } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';
import { WinBackOutreachEntity } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/win-back-outreach.entity';
import { ManagerCampaignEntity } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-campaign.entity';
import { GrievanceEntity } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';
import { SupportTicketEntity } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';
import { InquiryEntity } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';
import { MaintenanceRequestEntity } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';
import { MemberSubscriptionEntity } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/member-subscription.entity';
import { MembershipChangeRequestEntity } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/membership-change-request.entity';
import { ReferralEntity } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';
import { StoreOrderItemEntity } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/store-order-item.entity';
import { StoreOrderEntity } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/store-order.entity';
import { StoreProductEntity } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/store-product.entity';
import { PtAssignmentEntity } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-assignment.entity';
import { PtPackageEntity } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-package.entity';
import { TrainerShiftEntity } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/trainer-shift.entity';
import { ExerciseEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';
import { AssignedDietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/assigned-diet-plan.entity';
import { DietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/diet-plan.entity';
import { AssignedWorkoutPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/assigned-workout-plan.entity';
import { WorkoutPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';
import { TrainerProfileEntity } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-profile.entity';
import { MemberProgressLogEntity } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-repositories/member-progress-log.entity';
import { CoachingSessionEntity } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-repositories/coaching-session.entity';
import { TrainerNoteEntity } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-repositories/trainer-note.entity';
import { TrainerLeaveRequestEntity } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-leave-request.entity';
import { TrainerAvailabilityEntity } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-repositories/trainer-availability.entity';

/** Authoritative TENANT_DB entity list (4 core + 32 admin + 21 manager + 6 trainer = 63 tables). */
export const TENANT_HOST_ENTITIES = [
  EventsOutboxEntity,
  IdempotencyKeyEntity,
  AuditLogEntity,
  EventsLogEntity,
  BranchEntity,
  EquipmentEntity,
  TenantSettingEntity,
  TenantRolePermissionOverrideEntity,
  TenantStaffPermissionOverrideEntity,
  StaffEntity,
  BranchStaffEntity,
  StaffRatingEntity,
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
  MemberSubscriptionEntity,
  MembershipChangeRequestEntity,
  CommunicationAutomationEntity,
  WinBackOutreachEntity,
  ManagerCampaignEntity,
  InquiryEntity,
  GrievanceEntity,
  MaintenanceRequestEntity,
  ReferralEntity,
  SupportTicketEntity,
  StoreProductEntity,
  StoreOrderEntity,
  StoreOrderItemEntity,
  PtPackageEntity,
  PtAssignmentEntity,
  TrainerShiftEntity,
  ExerciseEntity,
  WorkoutPlanEntity,
  AssignedWorkoutPlanEntity,
  DietPlanEntity,
  AssignedDietPlanEntity,
  CoachingSessionEntity,
  MemberProgressLogEntity,
  TrainerProfileEntity,
  TrainerNoteEntity,
  TrainerLeaveRequestEntity,
  TrainerAvailabilityEntity,
] as const;
