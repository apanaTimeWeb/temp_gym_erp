import { mergeLocaleSources } from '@/i18n/merge_locale_sources';
import type { LocaleMessages } from '@/i18n/merge_locale_sources';
import authLoginEn from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/locales/en.json';
import authPasswordResetEn from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/locales/auth_password_reset_en.json';
import memberDashboardOverviewEn from '@/app/frontend_member/member_dashboard/dashboard_overview/locales/member_dashboard_overview_en.json';
import memberNavigationEn from '@/app/frontend_member/member_navigation/locales/member_navigation_en.json';
import memberMembershipOverviewEn from '@/app/frontend_member/member_membership/membership_overview/locales/member_membership_overview_en.json';
import memberAttendanceHistoryEn from '@/app/frontend_member/member_attendance/attendance_history/locales/member_attendance_history_en.json';
import memberBookingsOverviewEn from '@/app/frontend_member/member_bookings/bookings_overview/locales/member_bookings_overview_en.json';
import memberPaymentsHistoryEn from '@/app/frontend_member/member_payments/payments_history/locales/member_payments_history_en.json';
import memberProfileSettingsEn from '@/app/frontend_member/member_profile/profile_settings/locales/member_profile_settings_en.json';
import publicLandingEn from '@/app/frontend_public/public_landing/landing_experience/locales/public_landing_en.json';

// Trainer Locales
import trainerAccountNotificationsEn from '@/app/frontend_trainer/trainer_account/account_notifications/locales/trainer_account_notifications_en.json';
import trainerAccountProfileEn from '@/app/frontend_trainer/trainer_account/account_personal_profile/locales/trainer_account_personal_profile_en.json';
import trainerAccountSecurityEn from '@/app/frontend_trainer/trainer_account/account_security/locales/trainer_account_security_en.json';
import trainerDietEn from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/locales/coaching_diet_library_and_assignments_en.json';
import trainerExerciseEn from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/locales/trainer_coaching_exercise_management_en.json';
import trainerIndividualProgressEn from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/locales/trainer_coaching_individual_progress_tracking_en.json';
import trainerProgressComparisonEn from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/locales/trainer_coaching_progress_comparison_tracking_en.json';
import trainerSessionsEn from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/locales/coaching_sessions_en.json';
import trainerWorkoutPlansEn from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/locales/trainer_coaching_workout_plans_en.json';
import trainerDashboardOverviewEn from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/locales/trainer_dashboard_overview_en.json';
import trainerEarningsEn from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/locales/trainer_earnings_overview_and_ledger_en.json';
import trainerMembersEn from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/locales/trainer_members_directory_and_profile_en.json';
import trainerNotesEn from '@/app/frontend_trainer/trainer_members/members_trainer_notes/locales/trainer_members_trainer_notes_en.json';
import trainerNavigationEn from '@/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json';
import trainerLeaveRequestsEn from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/locales/trainer_operations_leave_requests_en.json';
import trainerMemberAttendanceEn from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/locales/trainer_operations_member_attendance_en.json';
import trainerAttendanceEn from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/locales/trainer_operations_trainer_attendance_en.json';
import trainerWeeklyAvailabilityEn from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/locales/trainer_operations_weekly_availability_en.json';

// Admin Locales
import adminAttendanceDashboardEn from '@/app/frontend_admin/admin_attendance/attendance_dashboard/locales/admin_attendance_dashboard_en.json';
import adminAttendanceReportsEn from '@/app/frontend_admin/admin_attendance/attendance_reports/locales/admin_attendance_reports_en.json';
import adminBillingCouponsEn from '@/app/frontend_admin/admin_billing/billing_coupons_management/locales/admin_billing_coupons_management_en.json';
import adminBillingPlansEn from '@/app/frontend_admin/admin_billing/billing_plans_catalog/locales/admin_billing_plans_catalog_en.json';
import adminBillingSubscriptionsEn from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/locales/admin_billing_subscriptions_overview_en.json';
import adminBillingInvoicesEn from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/locales/admin_billing_subscription_invoices_en.json';
import adminBillingPaymentMethodsEn from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/locales/admin_billing_subscription_payment_methods_en.json';
import adminBillingSubscriptionPlansEn from '@/app/frontend_admin/admin_billing/billing_subscription_plans/locales/admin_billing_subscription_plans_en.json';
import adminBillingUsageEn from '@/app/frontend_admin/admin_billing/billing_usage_analytics/locales/admin_billing_usage_analytics_en.json';
import adminCommunicationNoticesEn from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/locales/admin_communication_notices_and_announcements_en.json';
import adminCommunicationNotificationsEn from '@/app/frontend_admin/admin_communication/communication_notifications_center/locales/admin_communication_notifications_center_en.json';
import adminCommunicationWhatsappEn from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/locales/admin_communication_whatsapp_campaigns_en.json';
import adminDashboardOverviewEn from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_en.json';
import adminDataExportEn from '@/app/frontend_admin/admin_data_export/data_export_requests/locales/admin_data_export_requests_en.json';
import adminFinanceBranchPnLEn from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/locales/admin_finance_branch_profit_and_loss_en.json';
import adminFinanceExpensesEn from '@/app/frontend_admin/admin_finance/finance_expenses/locales/admin_finance_expenses_en.json';
import adminFinancePaymentsEn from '@/app/frontend_admin/admin_finance/finance_payments/locales/admin_finance_payments_en.json';
import adminFinancePayoutsEn from '@/app/frontend_admin/admin_finance/finance_payouts_management/locales/admin_finance_payouts_management_en.json';
import adminFinancePayrollEn from '@/app/frontend_admin/admin_finance/finance_payroll_management/locales/admin_finance_payroll_management_en.json';
import adminFinancePayrollReportEn from '@/app/frontend_admin/admin_finance/finance_payroll_report/locales/admin_finance_payroll_report_en.json';
import adminFinancePlanRevenueEn from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/locales/admin_finance_plan_revenue_analytics_en.json';
import adminFinancePnLReportEn from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/locales/admin_finance_profit_and_loss_report_en.json';
import adminFinanceRevenueReportEn from '@/app/frontend_admin/admin_finance/finance_revenue_report/locales/admin_finance_revenue_report_en.json';
import adminFinanceSalaryAdvanceEn from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/locales/admin_finance_salary_advance_management_en.json';
import adminFinanceStaffDuesEn from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/locales/admin_finance_staff_dues_management_en.json';
import adminFinanceStaffLedgerEn from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/locales/admin_finance_staff_ledger_management_en.json';
import adminFinanceSummaryEn from '@/app/frontend_admin/admin_finance/finance_summary/locales/admin_finance_summary_en.json';
import adminGymsBranchesEn from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/locales/admin_gyms_branches_directory_en.json';
import adminGymsComparisonEn from '@/app/frontend_admin/admin_gyms/gyms_comparison/locales/en.json';
import adminGymsHealthAlertsEn from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/locales/admin_gyms_health_alerts_monitoring_en.json';
import adminHrPerformanceEn from '@/app/frontend_admin/admin_hr/hr_performance_analytics/locales/admin_hr_performance_analytics_en.json';
import adminHrStaffEn from '@/app/frontend_admin/admin_hr/hr_staff_management/locales/admin_hr_staff_management_en.json';
import adminMembersBlacklistEn from '@/app/frontend_admin/admin_members/members_blacklist_management/locales/admin_members_blacklist_management_en.json';
import adminMembersDirectoryEn from '@/app/frontend_admin/admin_members/members_directory/locales/admin_members_directory_en.json';
import adminNavigationEn from '@/app/frontend_admin/admin_navigation/locales/admin_navigation_en.json';
import adminNavigationLayoutEn from '@/app/frontend_admin/admin_navigation/locales/admin_navigation_layout_en.json';
import adminProfileOverviewEn from '@/app/frontend_admin/admin_profile/profile_overview/locales/admin_profile_overview_en.json';
import adminReportsCrossDomainEn from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/locales/admin_reports_cross_domain_overview_en.json';
import adminSalesMembershipsEn from '@/app/frontend_admin/admin_sales/sales_memberships/locales/admin_sales_memberships_en.json';
import adminSalesGrowthReportEn from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/locales/admin_sales_membership_growth_report_en.json';
import adminSalesMembershipReportEn from '@/app/frontend_admin/admin_sales/sales_membership_report/locales/admin_sales_membership_report_en.json';
import adminSalesOverviewEn from '@/app/frontend_admin/admin_sales/sales_overview/locales/admin_sales_overview_en.json';
import adminSalesPendingPaymentsEn from '@/app/frontend_admin/admin_sales/sales_pending_payments/locales/admin_sales_pending_payments_en.json';
import adminSalesStoreSalesEn from '@/app/frontend_admin/admin_sales/sales_store_sales/locales/admin_sales_store_sales_en.json';
import adminSecurityAuditLogsEn from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/locales/admin_security_audit_logs_explorer_en.json';
import adminSecurityPermissionsEn from '@/app/frontend_admin/admin_security/security_permissions_management/locales/admin_security_permissions_management_en.json';
import adminSettingsManagementEn from '@/app/frontend_admin/admin_settings/settings_management/locales/admin_settings_management_en.json';

// Manager Locales
import managerAttendanceTrackingEn from '@/app/frontend_manager/manager_attendance/attendance_tracking/locales/manager_attendance_tracking_en.json';
import managerCommunicationsAutomationsEn from '@/app/frontend_manager/manager_communications/communications_automations/locales/manager_communications_campaigns_en.json';
import managerCommunicationsChurnRecoveryEn from '@/app/frontend_manager/manager_communications/communications_churn_recovery/locales/manager_communications_campaigns_en.json';
import managerCommunicationsComposeEn from '@/app/frontend_manager/manager_communications/communications_compose/locales/manager_communications_campaigns_en.json';
import managerCommunicationsHistoryEn from '@/app/frontend_manager/manager_communications/communications_history/locales/manager_communications_campaigns_en.json';
import managerCommunicationsNavEn from '@/app/frontend_manager/manager_communications/locales/manager_communications_navigation_en.json';
import managerNotificationsInboxEn from '@/app/frontend_manager/manager_communications/notifications_inbox/locales/manager_notifications_inbox_en.json';
import managerBusinessSettingsEn from '@/app/frontend_manager/manager_dashboard/business_settings/locales/manager_business_settings_en.json';
import managerDashboardOverviewEn from '@/app/frontend_manager/manager_dashboard/dashboard_overview/locales/manager_dashboard_overview_en.json';
import managerProfileAndSecurityEn from '@/app/frontend_manager/manager_dashboard/profile_and_security/locales/manager_profile_and_security_en.json';
import managerExpenseRegisterEn from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/locales/manager_expense_register_and_reporting_en.json';
import managerFinancePaymentsEn from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/locales/manager_finance_payments_and_summary_en.json';
import managerFinanceNavEn from '@/app/frontend_manager/manager_finance_expenses/locales/manager_finance_expenses_navigation_en.json';
import managerGrievanceResolutionEn from '@/app/frontend_manager/manager_grievances/grievance_resolution/locales/manager_grievance_resolution_en.json';
import managerSupportTicketsEn from '@/app/frontend_manager/manager_help_support/support_tickets/locales/manager_support_tickets_en.json';
import managerInfrastructureEn from '@/app/frontend_manager/manager_infrastructure/locales/manager_infrastructure_en.json';
import managerMocksEn from '@/app/frontend_manager/manager_infrastructure/mocks/manager_mocks_en.json';
import managerInquiriesPipelineEn from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/locales/manager_inquiries_pipeline_en.json';
import managerMaintenanceRequestsEn from '@/app/frontend_manager/manager_maintenance/maintenance_requests/locales/manager_maintenance_requests_en.json';
import managerMembersDirectoryEn from '@/app/frontend_manager/manager_members/members_directory/locales/manager_members_directory_en.json';
import managerMembershipLifecycleEn from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/locales/manager_membership_lifecycle_en.json';
import managerNavigationEn from '@/app/frontend_manager/manager_navigation/locales/manager_navigation_en.json';
import managerReportsReferralsNavEn from '@/app/frontend_manager/manager_reports_referrals/locales/manager_reports_referrals_navigation_en.json';
import managerReferralsRewardsEn from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/locales/manager_referrals_rewards_en.json';
import managerReportsOverviewEn from '@/app/frontend_manager/manager_reports_referrals/reports_overview/locales/manager_reports_overview_en.json';
import managerSalesBillingNavEn from '@/app/frontend_manager/manager_sales_billing/locales/manager_sales_billing_navigation_en.json';
import managerSalesOverviewEn from '@/app/frontend_manager/manager_sales_billing/sales_overview/locales/manager_sales_overview_en.json';
import managerStoreOrdersEn from '@/app/frontend_manager/manager_sales_billing/store_order_management/locales/manager_store_products_en.json';
import managerStorePosEn from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/locales/manager_store_products_en.json';
import managerStoreProductsCatalogEn from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/locales/manager_store_products_en.json';
import managerScheduleNavEn from '@/app/frontend_manager/manager_schedule_personal_training/locales/manager_schedule_personal_training_navigation_en.json';
import managerPtAssignmentsEn from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/locales/manager_pt_assignments_en.json';
import managerTrainerScheduleEn from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/locales/manager_trainer_schedule_en.json';
import managerStaffHrNavEn from '@/app/frontend_manager/manager_staff_hr/locales/manager_staff_hr_navigation_en.json';
import managerStaffPayrollEn from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/locales/manager_staff_payroll_and_attendance_en.json';
import managerStaffDirectoryEn from '@/app/frontend_manager/manager_staff_hr/staff_directory/locales/manager_staff_payroll_and_attendance_en.json';
import managerAssignedWorkoutsEn from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/locales/manager_workout_plans_en.json';
import managerExerciseLibraryEn from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/locales/manager_workout_plans_en.json';
import managerLibraryDietPlansEn from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/locales/manager_library_diet_plans_en.json';
import managerWorkoutDietNavEn from '@/app/frontend_manager/manager_workout_diet_library/locales/manager_workout_diet_library_navigation_en.json';
import managerWorkoutPlanManagementEn from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/locales/manager_workout_plans_en.json';

// Superadmin Locales
import superadminAccountProfileEn from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/locales/superadmin_account_profile_overview_en.json';
import superadminAccountSecurityEn from '@/app/frontend_superadmin/superadmin_account/account_security/locales/account_security_en.json';
import superadminAffiliatesManagementEn from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/locales/superadmin_affiliates_management_en.json';
import superadminAffiliatesPayoutEn from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/locales/affiliates_payout_history_en.json';
import superadminAnalyticsDashboardEn from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/locales/superadmin_analytics_dashboard_en.json';
import superadminAnalyticsCancellationsEn from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/locales/analytics_reports_cancellations_en.json';
import superadminAnalyticsReportsCenterEn from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/locales/superadmin_analytics_reports_center_en.json';
import superadminAnalyticsHealthEn from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/locales/analytics_reports_health_en.json';
import superadminAuditComplianceDashboardEn from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/locales/superadmin_audit_compliance_dashboard_en.json';
import superadminAuditComplianceGlobalAuditEn from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/locales/superadmin_audit_compliance_global_audit_overview_en.json';
import superadminBillingCouponsEn from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/locales/superadmin_billing_coupons_management_en.json';
import superadminBillingInvoicesEn from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/locales/superadmin_billing_invoices_management_en.json';
import superadminBillingPlansEn from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/locales/superadmin_billing_plans_management_en.json';
import superadminBillingUsageMetersEn from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/locales/superadmin_billing_usage_meters_dashboard_en.json';
import superadminCommunicationBroadcastsEn from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/locales/superadmin_communication_broadcasts_campaigns_en.json';
import superadminCommunicationMessagingEn from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/locales/superadmin_communication_messaging_center_en.json';
import superadminCommunicationNotificationsEn from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/locales/superadmin_communication_notifications_en.json';
import superadminDashboardOverviewEn from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/locales/superadmin_dashboard_overview_en.json';
import superadminGymsDetailEn from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/locales/superadmin_gyms_detail_en.json';
import superadminGymsDirectoryEn from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/locales/superadmin_gyms_directory_en.json';
import superadminPlatformFeaturesEn from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/locales/superadmin_platform_configuration_features_management_en.json';
import superadminPlatformIntegrationsEn from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/locales/superadmin_platform_configuration_integrations_management_en.json';
import superadminPlatformReleaseNotesEn from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/locales/platform_configuration_release_notes_en.json';
import superadminPlatformSettingsGeneralEn from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/locales/superadmin_platform_configuration_settings_general_en.json';
import superadminPlatformWhiteLabelingEn from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/locales/superadmin_platform_configuration_white_labeling_settings_en.json';
import superadminPlatformShellLayoutEn from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_en.json';
import superadminPlatformShellNavEn from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/locales/superadmin_platform_shell_navigation_en.json';
import superadminSupportTicketsEn from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/locales/superadmin_support_tickets_management_en.json';
import superadminSystemOpsBackupsEn from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/locales/superadmin_system_ops_backups_en.json';
import superadminSystemOpsCacheEn from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/locales/superadmin_system_ops_cache_management_en.json';
import superadminSystemOpsInfrastructureEn from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/locales/superadmin_system_ops_infrastructure_en.json';
import superadminSystemOpsJobsEn from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/locales/superadmin_system_ops_jobs_en.json';
import superadminSystemOpsMigrationsEn from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/locales/superadmin_system_ops_migrations_en.json';
import superadminSystemOpsOverviewEn from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/locales/superadmin_system_ops_en.json';
import superadminTeamManagementEn from '@/app/frontend_superadmin/superadmin_team/team_management/locales/superadmin_team_management_en.json';

const allSources: LocaleMessages[] = [
  authLoginEn,
  authPasswordResetEn,
  memberDashboardOverviewEn,
  memberNavigationEn,
  memberMembershipOverviewEn,
  memberAttendanceHistoryEn,
  memberBookingsOverviewEn,
  memberPaymentsHistoryEn,
  memberProfileSettingsEn,
  publicLandingEn,
  trainerNavigationEn,
  trainerDashboardOverviewEn,
  trainerAccountNotificationsEn,
  trainerAccountProfileEn,
  trainerAccountSecurityEn,
  trainerDietEn,
  trainerExerciseEn,
  trainerIndividualProgressEn,
  trainerProgressComparisonEn,
  trainerSessionsEn,
  trainerWorkoutPlansEn,
  trainerEarningsEn,
  trainerMembersEn,
  trainerNotesEn,
  trainerLeaveRequestsEn,
  trainerMemberAttendanceEn,
  trainerAttendanceEn,
  trainerWeeklyAvailabilityEn,
  // Admin
  adminAttendanceDashboardEn,
  adminAttendanceReportsEn,
  adminBillingCouponsEn,
  adminBillingPlansEn,
  adminBillingSubscriptionsEn,
  adminBillingInvoicesEn,
  adminBillingPaymentMethodsEn,
  adminBillingSubscriptionPlansEn,
  adminBillingUsageEn,
  adminCommunicationNoticesEn,
  adminCommunicationNotificationsEn,
  adminCommunicationWhatsappEn,
  adminDashboardOverviewEn,
  adminDataExportEn,
  adminFinanceBranchPnLEn,
  adminFinanceExpensesEn,
  adminFinancePaymentsEn,
  adminFinancePayoutsEn,
  adminFinancePayrollEn,
  adminFinancePayrollReportEn,
  adminFinancePlanRevenueEn,
  adminFinancePnLReportEn,
  adminFinanceRevenueReportEn,
  adminFinanceSalaryAdvanceEn,
  adminFinanceStaffDuesEn,
  adminFinanceStaffLedgerEn,
  adminFinanceSummaryEn,
  adminGymsBranchesEn,
  adminGymsComparisonEn,
  adminGymsHealthAlertsEn,
  adminHrPerformanceEn,
  adminHrStaffEn,
  adminMembersBlacklistEn,
  adminMembersDirectoryEn,
  adminNavigationEn,
  adminNavigationLayoutEn,
  adminProfileOverviewEn,
  adminReportsCrossDomainEn,
  adminSalesMembershipsEn,
  adminSalesGrowthReportEn,
  adminSalesMembershipReportEn,
  adminSalesOverviewEn,
  adminSalesPendingPaymentsEn,
  adminSalesStoreSalesEn,
  adminSecurityAuditLogsEn,
  adminSecurityPermissionsEn,
  adminSettingsManagementEn,
  // Manager
  managerAttendanceTrackingEn,
  managerCommunicationsAutomationsEn,
  managerCommunicationsChurnRecoveryEn,
  managerCommunicationsComposeEn,
  managerCommunicationsHistoryEn,
  managerCommunicationsNavEn,
  managerNotificationsInboxEn,
  managerBusinessSettingsEn,
  managerDashboardOverviewEn,
  managerProfileAndSecurityEn,
  managerExpenseRegisterEn,
  managerFinancePaymentsEn,
  managerFinanceNavEn,
  managerGrievanceResolutionEn,
  managerSupportTicketsEn,
  managerInfrastructureEn,
  managerMocksEn,
  managerInquiriesPipelineEn,
  managerMaintenanceRequestsEn,
  managerMembersDirectoryEn,
  managerMembershipLifecycleEn,
  managerNavigationEn,
  managerReportsReferralsNavEn,
  managerReferralsRewardsEn,
  managerReportsOverviewEn,
  managerSalesBillingNavEn,
  managerSalesOverviewEn,
  managerStoreOrdersEn,
  managerStorePosEn,
  managerStoreProductsCatalogEn,
  managerScheduleNavEn,
  managerPtAssignmentsEn,
  managerTrainerScheduleEn,
  managerStaffHrNavEn,
  managerStaffPayrollEn,
  managerStaffDirectoryEn,
  managerAssignedWorkoutsEn,
  managerExerciseLibraryEn,
  managerLibraryDietPlansEn,
  managerWorkoutDietNavEn,
  managerWorkoutPlanManagementEn,
  // Superadmin
  superadminAccountProfileEn,
  superadminAccountSecurityEn,
  superadminAffiliatesManagementEn,
  superadminAffiliatesPayoutEn,
  superadminAnalyticsDashboardEn,
  superadminAnalyticsCancellationsEn,
  superadminAnalyticsReportsCenterEn,
  superadminAnalyticsHealthEn,
  superadminAuditComplianceDashboardEn,
  superadminAuditComplianceGlobalAuditEn,
  superadminBillingCouponsEn,
  superadminBillingInvoicesEn,
  superadminBillingPlansEn,
  superadminBillingUsageMetersEn,
  superadminCommunicationBroadcastsEn,
  superadminCommunicationMessagingEn,
  superadminCommunicationNotificationsEn,
  superadminDashboardOverviewEn,
  superadminGymsDetailEn,
  superadminGymsDirectoryEn,
  superadminPlatformFeaturesEn,
  superadminPlatformIntegrationsEn,
  superadminPlatformReleaseNotesEn,
  superadminPlatformSettingsGeneralEn,
  superadminPlatformWhiteLabelingEn,
  superadminPlatformShellLayoutEn,
  superadminPlatformShellNavEn,
  superadminSupportTicketsEn,
  superadminSystemOpsBackupsEn,
  superadminSystemOpsCacheEn,
  superadminSystemOpsInfrastructureEn,
  superadminSystemOpsJobsEn,
  superadminSystemOpsMigrationsEn,
  superadminSystemOpsOverviewEn,
  superadminTeamManagementEn,
];

export const appMessages = mergeLocaleSources([{
  host_session: { logout_failed: 'Sign-out could not be confirmed. Please retry.', retry: 'Retry' },
}, ...allSources]);

export default appMessages;

