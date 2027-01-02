// RESPONSIBILITY: Explicit chronological ordered host registry for ALL TENANT_DB migrations (Rule 24A).
// FLOW: Host composition layer (AppModule & scripts/run-migrations.ts) -> aggregates pure core + all 50 TENANT_DB feature migrations.

import { TENANT_RUNTIME_MIGRATIONS as CORE_TENANT_MIGRATIONS } from '@/core/database/tenant-runtime-migrations.registry';

import { AdminAttendanceCreateAttendanceRecordsTable1766478840000 } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-migrations/1766478840000-AdminAttendance-CreateAttendanceRecordsTable';
import { AdminAttendanceAddDashboardMetadataAndConstraints1766481300000 } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-migrations/1766481300000-AdminAttendance-AddDashboardMetadataAndConstraints';
import { AdminAttendanceAddHalfDayStatus1766501000000 } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-migrations/1766501000000-AdminAttendance-AddHalfDayStatus';
import { AdminBillingCouponsCreateCouponsTables1766478720000 } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-migrations/1766478720000-AdminBillingCoupons-CreateCouponsTables';
import { AdminBillingCouponsAddMetadataAndScopeColumns1766481180000 } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-migrations/1766481180000-AdminBillingCoupons-AddMetadataAndScopeColumns';
import { AdminBillingPlansCreateMembershipPlansTable1766478660000 } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-migrations/1766478660000-AdminBillingPlans-CreateMembershipPlansTable';
import { AdminBillingPlansAddTierPricingColumns1766481120000 } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-migrations/1766481120000-AdminBillingPlans-AddTierPricingColumns';
import { AdminBillingPayMethodsCreatePayMethodsTable1766478780000 } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-migrations/1766478780000-AdminBillingPayMethods-CreatePayMethodsTable';
import { AdminBillingPayMethodsAddMethodTypeAndDisplayColumns1766481240000 } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-migrations/1766481240000-AdminBillingPayMethods-AddMethodTypeAndDisplayColumns';
import { AdminCommNoticesCreateAnnouncementsTable1766479380000 } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-migrations/1766479380000-AdminCommNotices-CreateAnnouncementsTable';
import { AdminCommNoticesAddAnnouncementMetadataAndTargeting1766481840000 } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-migrations/1766481840000-AdminCommNotices-AddAnnouncementMetadataAndTargeting';
import { AdminCommNotifsCreateNotificationsTable1766479440000 } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-migrations/1766479440000-AdminCommNotifs-CreateNotificationsTable';
import { AdminCommNotifsAddSeverityAndInboxIndexes1766481900000 } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-migrations/1766481900000-AdminCommNotifs-AddSeverityAndInboxIndexes';
import { AdminCommCampaignsCreateCampaignTables1766479500000 } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-migrations/1766479500000-AdminCommCampaigns-CreateCampaignTables';
import { AdminCommCampaignsAddTemplateAndDeliveryConstraints1766481960000 } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-migrations/1766481960000-AdminCommCampaigns-AddTemplateAndDeliveryConstraints';
import { AdminDataExportCreateExportRequestsTable1766479560000 } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-migrations/1766479560000-AdminDataExport-CreateExportRequestsTable';
import { AdminDataExportAddRequestMetadataAndConstraints1766482020000 } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-migrations/1766482020000-AdminDataExport-AddRequestMetadataAndConstraints';
import { AdminFinanceExpensesCreateExpensesTable1766479020000 } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-migrations/1766479020000-AdminFinanceExpenses-CreateExpensesTable';
import { AdminFinanceExpensesAddExpenseMetadataAndConstraints1766481480000 } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-migrations/1766481480000-AdminFinanceExpenses-AddExpenseMetadataAndConstraints';
import { AdminFinanceExpensesAddAmountGtZeroCheck1766483580000 } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-migrations/1766483580000-AdminFinanceExpenses-AddAmountGtZeroCheck';
import { AdminFinancePaymentsCreatePaymentTables1766478960000 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1766478960000-AdminFinancePayments-CreatePaymentTables';
import { AdminFinancePaymentsAddInvoiceAndMetadataColumns1766481420000 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1766481420000-AdminFinancePayments-AddInvoiceAndMetadataColumns';
import { AdminFinancePaymentsAddSubscriptionAndPlanColumns1766482320000 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1766482320000-AdminFinancePayments-AddSubscriptionAndPlanColumns';
import { AdminFinancePayoutsCreatePayoutsTable1766479080000 } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-migrations/1766479080000-AdminFinancePayouts-CreatePayoutsTable';
import { AdminFinancePayoutsAddPayoutSettlementMetadata1766481540000 } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-migrations/1766481540000-AdminFinancePayouts-AddPayoutSettlementMetadata';
import { AdminFinancePayrollCreatePayrollsTable1766479140000 } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-migrations/1766479140000-AdminFinancePayroll-CreatePayrollsTable';
import { AdminFinancePayrollAddPayrollMetadataAndConstraints1766481600000 } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-migrations/1766481600000-AdminFinancePayroll-AddPayrollMetadataAndConstraints';
import { AdminFinanceAdvancesCreateSalaryAdvancesTable1766479200000 } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-migrations/1766479200000-AdminFinanceAdvances-CreateSalaryAdvancesTable';
import { AdminFinanceAdvancesAddAdvanceMetadataAndConstraints1766481660000 } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-migrations/1766481660000-AdminFinanceAdvances-AddAdvanceMetadataAndConstraints';
import { AdminFinanceStaffDuesCreateStaffDuesTable1766479260000 } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-migrations/1766479260000-AdminFinanceStaffDues-CreateStaffDuesTable';
import { AdminFinanceStaffDuesAddDueMetadataAndConstraints1766481720000 } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-migrations/1766481720000-AdminFinanceStaffDues-AddDueMetadataAndConstraints';
import { AdminFinanceLedgerCreateLedgerTables1766478900000 } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-migrations/1766478900000-AdminFinanceLedger-CreateLedgerTables';
import { AdminFinanceLedgerAddIntegrityConstraintsAndTriggers1766481360000 } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-migrations/1766481360000-AdminFinanceLedger-AddIntegrityConstraintsAndTriggers';
import { AdminGymsBranchesCreateBranchesTable1766478300000 } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-migrations/1766478300000-AdminGymsBranches-CreateBranchesTable';
import { AdminGymsBranchesAddBranchDirectoryColumns1766480820000 } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-migrations/1766480820000-AdminGymsBranches-AddBranchDirectoryColumns';
import { AdminGymsBranchesCreateEquipmentTable1766482140000 } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-migrations/1766482140000-AdminGymsBranches-CreateEquipmentTable';
import { AdminGymsHealthCreateHealthAlertsTable1766479620000 } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-migrations/1766479620000-AdminGymsHealth-CreateHealthAlertsTable';
import { AdminGymsHealthAddAlertMetadataAndConstraints1766482080000 } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-migrations/1766482080000-AdminGymsHealth-AddAlertMetadataAndConstraints';
import { AdminHrStaffCreateStaffAndBranchStaff1766478480000 } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-migrations/1766478480000-AdminHrStaff-CreateStaffAndBranchStaff';
import { AdminHrStaffAddProfileAndPiiColumns1766480940000 } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-migrations/1766480940000-AdminHrStaff-AddProfileAndPiiColumns';
import { AdminHrStaffCreateStaffRatingsTable1766482200000 } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-migrations/1766482200000-AdminHrStaff-CreateStaffRatingsTable';
import { AdminMembersBlacklistCreateBlacklistTable1766478600000 } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-migrations/1766478600000-AdminMembersBlacklist-CreateBlacklistTable';
import { AdminMembersBlacklistAddScopeAndHistoryColumns1766481060000 } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-migrations/1766481060000-AdminMembersBlacklist-AddScopeAndHistoryColumns';
import { AdminMembersDirCreateMembersTable1766478540000 } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1766478540000-AdminMembersDir-CreateMembersTable';
import { AdminMembersDirAddMemberProfileColumns1766481000000 } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1766481000000-AdminMembersDir-AddMemberProfileColumns';
import { AdminMembersDirAddAddedByColumn1766482260000 } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1766482260000-AdminMembersDir-AddAddedByColumn';
import { AdminSalesOverviewCreateReferralSourcesTable1766479320000 } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-migrations/1766479320000-AdminSalesOverview-CreateReferralSourcesTable';
import { AdminSalesOverviewAddReferralSourceConstraintsAndIndexes1766481780000 } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-migrations/1766481780000-AdminSalesOverview-AddReferralSourceConstraintsAndIndexes';
import { AdminSecurityPermsCreatePermOverridesTable1766478420000 } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-migrations/1766478420000-AdminSecurityPerms-CreatePermOverridesTable';
import { AdminSecurityPermsCreateStaffPermOverridesTable1766480880000 } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-migrations/1766480880000-AdminSecurityPerms-CreateStaffPermOverridesTable';
import { AdminSettingsCreateTenantSettingsTable1766478360000 } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-migrations/1766478360000-AdminSettings-CreateTenantSettingsTable';
import { ManagerCommAutomationsCreateAutomationsTable1766479740000 } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-migrations/1766479740000-ManagerCommAutomations-CreateAutomationsTable';
import { ManagerCommAutomationsAddRuleConfigColumns1766482740000 } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-migrations/1766482740000-ManagerCommAutomations-AddRuleConfigColumns';
import { ManagerCommChurnRecoveryCreateWinBackOutreachTable1766483340000 } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-migrations/1766483340000-ManagerCommChurnRecovery-CreateWinBackOutreachTable';
import { ManagerCommComposeCreateManagerCampaignsTable1766483400000 } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-migrations/1766483400000-ManagerCommCompose-CreateManagerCampaignsTable';
import { ManagerGrievancesCreateGrievancesTable1766479860000 } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-migrations/1766479860000-ManagerGrievances-CreateGrievancesTable';
import { ManagerGrievancesAddCategoryMemberNameAndResolution1766482560000 } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-migrations/1766482560000-ManagerGrievances-AddCategoryMemberNameAndResolution';
import { ManagerSupportCreateSupportTicketsTable1766480040000 } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-migrations/1766480040000-ManagerSupport-CreateSupportTicketsTable';
import { ManagerSupportAddTicketNumberCategoryAndMessages1766482680000 } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-migrations/1766482680000-ManagerSupport-AddTicketNumberCategoryAndMessages';
import { ManagerInquiriesCreateInquiriesTable1766479800000 } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-migrations/1766479800000-ManagerInquiries-CreateInquiriesTable';
import { ManagerInquiriesAddPipelineFieldsAndFollowUpStatus1766482500000 } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-migrations/1766482500000-ManagerInquiries-AddPipelineFieldsAndFollowUpStatus';
import { ManagerMaintenanceCreateMaintenanceTable1766479920000 } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-migrations/1766479920000-ManagerMaintenance-CreateMaintenanceTable';
import { ManagerMaintenanceAddVendorCostAndResolution1766482620000 } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-migrations/1766482620000-ManagerMaintenance-AddVendorCostAndResolution';
import { ManagerMembershipLifecycleCreateSubTables1766479680000 } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-migrations/1766479680000-ManagerMembershipLifecycle-CreateSubTables';
import { ManagerMembershipLifecycleAddFreezeAndChangeReqColumns1766482800000 } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-migrations/1766482800000-ManagerMembershipLifecycle-AddFreezeAndChangeReqColumns';
import { ManagerMembershipLifecycleAddPaidLteTotalCheck1766483520000 } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-migrations/1766483520000-ManagerMembershipLifecycle-AddPaidLteTotalCheck';
import { ManagerReferralsCreateReferralsTable1766479980000 } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-migrations/1766479980000-ManagerReferrals-CreateReferralsTable';
import { ManagerReferralsAddStatusRewardAndAuditColumns1766482860000 } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-migrations/1766482860000-ManagerReferrals-AddStatusRewardAndAuditColumns';
import { ManagerStoreOrdersCreateOrdersTables1766480160000 } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-migrations/1766480160000-ManagerStoreOrders-CreateOrdersTables';
import { ManagerStoreOrdersAddMethodColumn1766482380000 } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-migrations/1766482380000-ManagerStoreOrders-AddMethodColumn';
import { ManagerStoreOrdersAddNotesGstAndReturnStatus1766482980000 } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-migrations/1766482980000-ManagerStoreOrders-AddNotesGstAndReturnStatus';
import { ManagerStoreProductsCreateProductsTable1766480100000 } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-migrations/1766480100000-ManagerStoreProducts-CreateProductsTable';
import { ManagerStoreProductsAddCategoryColumn1766482440000 } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-migrations/1766482440000-ManagerStoreProducts-AddCategoryColumn';
import { ManagerStoreProductsAddCatalogDetailColumns1766482920000 } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-migrations/1766482920000-ManagerStoreProducts-AddCatalogDetailColumns';
import { ManagerPtAssignmentsCreatePtTables1766480220000 } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-migrations/1766480220000-ManagerPtAssignments-CreatePtTables';
import { ManagerPtAssignmentsAddSessionAndPaymentColumns1766483040000 } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-migrations/1766483040000-ManagerPtAssignments-AddSessionAndPaymentColumns';
import { ManagerTrainerScheduleCreateShiftsTable1766480280000 } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-migrations/1766480280000-ManagerTrainerSchedule-CreateShiftsTable';
import { ManagerTrainerScheduleAddStatusLocationNotesAndSub1766483100000 } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-migrations/1766483100000-ManagerTrainerSchedule-AddStatusLocationNotesAndSub';
import { ManagerExerciseLibCreateExercisesTable1766480340000 } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-migrations/1766480340000-ManagerExerciseLib-CreateExercisesTable';
import { ManagerExerciseLibAddMuscleGroupsDifficultyAndAudit1766483160000 } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-migrations/1766483160000-ManagerExerciseLib-AddMuscleGroupsDifficultyAndAudit';
import { ManagerDietPlansCreateDietTables1766480460000 } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-migrations/1766480460000-ManagerDietPlans-CreateDietTables';
import { ManagerDietPlansAddMacrosStatusAndDeletionRequests1766483280000 } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-migrations/1766483280000-ManagerDietPlans-AddMacrosStatusAndDeletionRequests';
import { ManagerWorkoutPlansCreateWorkoutTables1766480400000 } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-migrations/1766480400000-ManagerWorkoutPlans-CreateWorkoutTables';
import { ManagerWorkoutPlansAddPlanMetadataAndIndexes1766483220000 } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-migrations/1766483220000-ManagerWorkoutPlans-AddPlanMetadataAndIndexes';
import { TrainerAccountProfileCreateTrainerProfilesTable1766483460000 } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-migrations/1766483460000-TrainerAccountProfile-CreateTrainerProfilesTable';
import { TrainerProgressCreateProgressLogsTable1766480580000 } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-migrations/1766480580000-TrainerProgress-CreateProgressLogsTable';
import { TrainerCoachingSessionsCreateSessionsTable1766480520000 } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-migrations/1766480520000-TrainerCoachingSessions-CreateSessionsTable';
import { TrainerNotesCreateTrainerNotesTable1766480640000 } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-migrations/1766480640000-TrainerNotes-CreateTrainerNotesTable';
import { TrainerLeavesCreateLeaveRequestsTable1766480700000 } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-migrations/1766480700000-TrainerLeaves-CreateLeaveRequestsTable';
import { TrainerAvailCreateAvailabilityTable1766480760000 } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-migrations/1766480760000-TrainerAvail-CreateAvailabilityTable';

/**
 * Authoritative host-level ordered TENANT_DB migrations registry (90 migrations total; ZERO globs — Rule 24A).
 */
export const TENANT_RUNTIME_MIGRATIONS = [
  ...CORE_TENANT_MIGRATIONS,
  AdminGymsBranchesCreateBranchesTable1766478300000,
  AdminSettingsCreateTenantSettingsTable1766478360000,
  AdminSecurityPermsCreatePermOverridesTable1766478420000,
  AdminHrStaffCreateStaffAndBranchStaff1766478480000,
  AdminMembersDirCreateMembersTable1766478540000,
  AdminMembersBlacklistCreateBlacklistTable1766478600000,
  AdminBillingPlansCreateMembershipPlansTable1766478660000,
  AdminBillingCouponsCreateCouponsTables1766478720000,
  AdminBillingPayMethodsCreatePayMethodsTable1766478780000,
  AdminAttendanceCreateAttendanceRecordsTable1766478840000,
  AdminFinanceLedgerCreateLedgerTables1766478900000,
  AdminFinancePaymentsCreatePaymentTables1766478960000,
  AdminFinanceExpensesCreateExpensesTable1766479020000,
  AdminFinancePayoutsCreatePayoutsTable1766479080000,
  AdminFinancePayrollCreatePayrollsTable1766479140000,
  AdminFinanceAdvancesCreateSalaryAdvancesTable1766479200000,
  AdminFinanceStaffDuesCreateStaffDuesTable1766479260000,
  AdminSalesOverviewCreateReferralSourcesTable1766479320000,
  AdminCommNoticesCreateAnnouncementsTable1766479380000,
  AdminCommNotifsCreateNotificationsTable1766479440000,
  AdminCommCampaignsCreateCampaignTables1766479500000,
  AdminDataExportCreateExportRequestsTable1766479560000,
  AdminGymsHealthCreateHealthAlertsTable1766479620000,
  ManagerMembershipLifecycleCreateSubTables1766479680000,
  ManagerCommAutomationsCreateAutomationsTable1766479740000,
  ManagerInquiriesCreateInquiriesTable1766479800000,
  ManagerGrievancesCreateGrievancesTable1766479860000,
  ManagerMaintenanceCreateMaintenanceTable1766479920000,
  ManagerReferralsCreateReferralsTable1766479980000,
  ManagerSupportCreateSupportTicketsTable1766480040000,
  ManagerStoreProductsCreateProductsTable1766480100000,
  ManagerStoreOrdersCreateOrdersTables1766480160000,
  ManagerPtAssignmentsCreatePtTables1766480220000,
  ManagerTrainerScheduleCreateShiftsTable1766480280000,
  ManagerExerciseLibCreateExercisesTable1766480340000,
  ManagerWorkoutPlansCreateWorkoutTables1766480400000,
  ManagerDietPlansCreateDietTables1766480460000,
  TrainerCoachingSessionsCreateSessionsTable1766480520000,
  TrainerProgressCreateProgressLogsTable1766480580000,
  TrainerNotesCreateTrainerNotesTable1766480640000,
  TrainerLeavesCreateLeaveRequestsTable1766480700000,
  TrainerAvailCreateAvailabilityTable1766480760000,
  AdminGymsBranchesAddBranchDirectoryColumns1766480820000,
  AdminSecurityPermsCreateStaffPermOverridesTable1766480880000,
  AdminHrStaffAddProfileAndPiiColumns1766480940000,
  AdminMembersDirAddMemberProfileColumns1766481000000,
  AdminMembersBlacklistAddScopeAndHistoryColumns1766481060000,
  AdminBillingPlansAddTierPricingColumns1766481120000,
  AdminBillingCouponsAddMetadataAndScopeColumns1766481180000,
  AdminBillingPayMethodsAddMethodTypeAndDisplayColumns1766481240000,
  AdminAttendanceAddDashboardMetadataAndConstraints1766481300000,
  AdminFinanceLedgerAddIntegrityConstraintsAndTriggers1766481360000,
  AdminFinancePaymentsAddInvoiceAndMetadataColumns1766481420000,
  AdminFinanceExpensesAddExpenseMetadataAndConstraints1766481480000,
  AdminFinancePayoutsAddPayoutSettlementMetadata1766481540000,
  AdminFinancePayrollAddPayrollMetadataAndConstraints1766481600000,
  AdminFinanceAdvancesAddAdvanceMetadataAndConstraints1766481660000,
  AdminFinanceStaffDuesAddDueMetadataAndConstraints1766481720000,
  AdminSalesOverviewAddReferralSourceConstraintsAndIndexes1766481780000,
  AdminCommNoticesAddAnnouncementMetadataAndTargeting1766481840000,
  AdminCommNotifsAddSeverityAndInboxIndexes1766481900000,
  AdminCommCampaignsAddTemplateAndDeliveryConstraints1766481960000,
  AdminDataExportAddRequestMetadataAndConstraints1766482020000,
  AdminGymsHealthAddAlertMetadataAndConstraints1766482080000,
  AdminGymsBranchesCreateEquipmentTable1766482140000,
  AdminHrStaffCreateStaffRatingsTable1766482200000,
  AdminMembersDirAddAddedByColumn1766482260000,
  AdminFinancePaymentsAddSubscriptionAndPlanColumns1766482320000,
  ManagerStoreOrdersAddMethodColumn1766482380000,
  ManagerStoreProductsAddCategoryColumn1766482440000,
  ManagerInquiriesAddPipelineFieldsAndFollowUpStatus1766482500000,
  ManagerGrievancesAddCategoryMemberNameAndResolution1766482560000,
  ManagerMaintenanceAddVendorCostAndResolution1766482620000,
  ManagerSupportAddTicketNumberCategoryAndMessages1766482680000,
  ManagerCommAutomationsAddRuleConfigColumns1766482740000,
  ManagerMembershipLifecycleAddFreezeAndChangeReqColumns1766482800000,
  ManagerReferralsAddStatusRewardAndAuditColumns1766482860000,
  ManagerStoreProductsAddCatalogDetailColumns1766482920000,
  ManagerStoreOrdersAddNotesGstAndReturnStatus1766482980000,
  ManagerPtAssignmentsAddSessionAndPaymentColumns1766483040000,
  ManagerTrainerScheduleAddStatusLocationNotesAndSub1766483100000,
  ManagerExerciseLibAddMuscleGroupsDifficultyAndAudit1766483160000,
  ManagerWorkoutPlansAddPlanMetadataAndIndexes1766483220000,
  ManagerDietPlansAddMacrosStatusAndDeletionRequests1766483280000,
  ManagerCommChurnRecoveryCreateWinBackOutreachTable1766483340000,
  ManagerCommComposeCreateManagerCampaignsTable1766483400000,
  TrainerAccountProfileCreateTrainerProfilesTable1766483460000,
  ManagerMembershipLifecycleAddPaidLteTotalCheck1766483520000,
  AdminFinanceExpensesAddAmountGtZeroCheck1766483580000,
  AdminAttendanceAddHalfDayStatus1766501000000,
] as const;
