// Keep order aligned with the audited English host registry.
import { mergeLocaleSources } from '@/i18n/merge_locale_sources';
import type { LocaleMessages } from '@/i18n/merge_locale_sources';
import authLoginHi from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/locales/hi.json';
import authPasswordResetHi from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/locales/auth_password_reset_hi.json';
import memberDashboardOverviewHi from '@/app/frontend_member/member_dashboard/dashboard_overview/locales/member_dashboard_overview_hi.json';
import memberNavigationHi from '@/app/frontend_member/member_navigation/locales/member_navigation_hi.json';
import memberMembershipOverviewHi from '@/app/frontend_member/member_membership/membership_overview/locales/member_membership_overview_hi.json';
import memberAttendanceHistoryHi from '@/app/frontend_member/member_attendance/attendance_history/locales/member_attendance_history_hi.json';
import memberBookingsOverviewHi from '@/app/frontend_member/member_bookings/bookings_overview/locales/member_bookings_overview_hi.json';
import memberPaymentsHistoryHi from '@/app/frontend_member/member_payments/payments_history/locales/member_payments_history_hi.json';
import memberProfileSettingsHi from '@/app/frontend_member/member_profile/profile_settings/locales/member_profile_settings_hi.json';
import publicLandingHi from '@/app/frontend_public/public_landing/landing_experience/locales/public_landing_hi.json';
import trainerNavigationHi from '@/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_hi.json';
import trainerDashboardOverviewHi from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/locales/trainer_dashboard_overview_hi.json';
import trainerAccountNotificationsHi from '@/app/frontend_trainer/trainer_account/account_notifications/locales/trainer_account_notifications_hi.json';
import trainerAccountProfileHi from '@/app/frontend_trainer/trainer_account/account_personal_profile/locales/trainer_account_personal_profile_hi.json';
import trainerAccountSecurityHi from '@/app/frontend_trainer/trainer_account/account_security/locales/trainer_account_security_hi.json';
import trainerDietHi from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/locales/coaching_diet_library_and_assignments_hi.json';
import trainerExerciseHi from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/locales/trainer_coaching_exercise_management_hi.json';
import trainerIndividualProgressHi from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/locales/trainer_coaching_individual_progress_tracking_hi.json';
import trainerProgressComparisonHi from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/locales/trainer_coaching_progress_comparison_tracking_hi.json';
import trainerSessionsHi from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/locales/coaching_sessions_hi.json';
import trainerWorkoutPlansHi from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/locales/trainer_coaching_workout_plans_hi.json';
import trainerEarningsHi from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/locales/trainer_earnings_overview_and_ledger_hi.json';
import trainerMembersHi from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/locales/trainer_members_directory_and_profile_hi.json';
import trainerNotesHi from '@/app/frontend_trainer/trainer_members/members_trainer_notes/locales/trainer_members_trainer_notes_hi.json';
import trainerLeaveRequestsHi from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/locales/trainer_operations_leave_requests_hi.json';
import trainerMemberAttendanceHi from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/locales/trainer_operations_member_attendance_hi.json';
import trainerAttendanceHi from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/locales/trainer_operations_trainer_attendance_hi.json';
import trainerWeeklyAvailabilityHi from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/locales/trainer_operations_weekly_availability_hi.json';
import adminAttendanceDashboardHi from '@/app/frontend_admin/admin_attendance/attendance_dashboard/locales/admin_attendance_dashboard_hi.json';
import adminAttendanceReportsHi from '@/app/frontend_admin/admin_attendance/attendance_reports/locales/admin_attendance_reports_hi.json';
import adminBillingCouponsHi from '@/app/frontend_admin/admin_billing/billing_coupons_management/locales/admin_billing_coupons_management_hi.json';
import adminBillingPlansHi from '@/app/frontend_admin/admin_billing/billing_plans_catalog/locales/admin_billing_plans_catalog_hi.json';
import adminBillingSubscriptionsHi from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/locales/admin_billing_subscriptions_overview_hi.json';
import adminBillingInvoicesHi from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/locales/admin_billing_subscription_invoices_hi.json';
import adminBillingPaymentMethodsHi from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/locales/admin_billing_subscription_payment_methods_hi.json';
import adminBillingSubscriptionPlansHi from '@/app/frontend_admin/admin_billing/billing_subscription_plans/locales/admin_billing_subscription_plans_hi.json';
import adminBillingUsageHi from '@/app/frontend_admin/admin_billing/billing_usage_analytics/locales/admin_billing_usage_analytics_hi.json';
import adminCommunicationNoticesHi from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/locales/admin_communication_notices_and_announcements_hi.json';
import adminCommunicationNotificationsHi from '@/app/frontend_admin/admin_communication/communication_notifications_center/locales/admin_communication_notifications_center_hi.json';
import adminCommunicationWhatsappHi from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/locales/admin_communication_whatsapp_campaigns_hi.json';
import adminDashboardOverviewHi from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_hi.json';
import adminDataExportHi from '@/app/frontend_admin/admin_data_export/data_export_requests/locales/admin_data_export_requests_hi.json';
import adminFinanceBranchPnLHi from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/locales/admin_finance_branch_profit_and_loss_hi.json';
import adminFinanceExpensesHi from '@/app/frontend_admin/admin_finance/finance_expenses/locales/admin_finance_expenses_hi.json';
import adminFinancePaymentsHi from '@/app/frontend_admin/admin_finance/finance_payments/locales/admin_finance_payments_hi.json';
import adminFinancePayoutsHi from '@/app/frontend_admin/admin_finance/finance_payouts_management/locales/admin_finance_payouts_management_hi.json';
import adminFinancePayrollHi from '@/app/frontend_admin/admin_finance/finance_payroll_management/locales/admin_finance_payroll_management_hi.json';
import adminFinancePayrollReportHi from '@/app/frontend_admin/admin_finance/finance_payroll_report/locales/admin_finance_payroll_report_hi.json';
import adminFinancePlanRevenueHi from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/locales/admin_finance_plan_revenue_analytics_hi.json';
import adminFinancePnLReportHi from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/locales/admin_finance_profit_and_loss_report_hi.json';
import adminFinanceRevenueReportHi from '@/app/frontend_admin/admin_finance/finance_revenue_report/locales/admin_finance_revenue_report_hi.json';
import adminFinanceSalaryAdvanceHi from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/locales/admin_finance_salary_advance_management_hi.json';
import adminFinanceStaffDuesHi from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/locales/admin_finance_staff_dues_management_hi.json';
import adminFinanceStaffLedgerHi from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/locales/admin_finance_staff_ledger_management_hi.json';
import adminFinanceSummaryHi from '@/app/frontend_admin/admin_finance/finance_summary/locales/admin_finance_summary_hi.json';
import adminGymsBranchesHi from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/locales/admin_gyms_branches_directory_hi.json';
import adminGymsComparisonHi from '@/app/frontend_admin/admin_gyms/gyms_comparison/locales/hi.json';
import adminGymsHealthAlertsHi from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/locales/admin_gyms_health_alerts_monitoring_hi.json';
import adminHrPerformanceHi from '@/app/frontend_admin/admin_hr/hr_performance_analytics/locales/admin_hr_performance_analytics_hi.json';
import adminHrStaffHi from '@/app/frontend_admin/admin_hr/hr_staff_management/locales/admin_hr_staff_management_hi.json';
import adminMembersBlacklistHi from '@/app/frontend_admin/admin_members/members_blacklist_management/locales/admin_members_blacklist_management_hi.json';
import adminMembersDirectoryHi from '@/app/frontend_admin/admin_members/members_directory/locales/admin_members_directory_hi.json';
import adminNavigationHi from '@/app/frontend_admin/admin_navigation/locales/admin_navigation_hi.json';
import adminNavigationLayoutHi from '@/app/frontend_admin/admin_navigation/locales/admin_navigation_layout_hi.json';
import adminProfileOverviewHi from '@/app/frontend_admin/admin_profile/profile_overview/locales/admin_profile_overview_hi.json';
import adminReportsCrossDomainHi from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/locales/admin_reports_cross_domain_overview_hi.json';
import adminSalesMembershipsHi from '@/app/frontend_admin/admin_sales/sales_memberships/locales/admin_sales_memberships_hi.json';
import adminSalesGrowthReportHi from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/locales/admin_sales_membership_growth_report_hi.json';
import adminSalesMembershipReportHi from '@/app/frontend_admin/admin_sales/sales_membership_report/locales/admin_sales_membership_report_hi.json';
import adminSalesOverviewHi from '@/app/frontend_admin/admin_sales/sales_overview/locales/admin_sales_overview_hi.json';
import adminSalesPendingPaymentsHi from '@/app/frontend_admin/admin_sales/sales_pending_payments/locales/admin_sales_pending_payments_hi.json';
import adminSalesStoreSalesHi from '@/app/frontend_admin/admin_sales/sales_store_sales/locales/admin_sales_store_sales_hi.json';
import adminSecurityAuditLogsHi from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/locales/admin_security_audit_logs_explorer_hi.json';
import adminSecurityPermissionsHi from '@/app/frontend_admin/admin_security/security_permissions_management/locales/admin_security_permissions_management_hi.json';
import adminSettingsManagementHi from '@/app/frontend_admin/admin_settings/settings_management/locales/admin_settings_management_hi.json';
import managerAttendanceTrackingHi from '@/app/frontend_manager/manager_attendance/attendance_tracking/locales/manager_attendance_tracking_hi.json';
import managerCommunicationsAutomationsHi from '@/app/frontend_manager/manager_communications/communications_automations/locales/manager_communications_campaigns_hi.json';
import managerCommunicationsChurnRecoveryHi from '@/app/frontend_manager/manager_communications/communications_churn_recovery/locales/manager_communications_campaigns_hi.json';
import managerCommunicationsComposeHi from '@/app/frontend_manager/manager_communications/communications_compose/locales/manager_communications_campaigns_hi.json';
import managerCommunicationsHistoryHi from '@/app/frontend_manager/manager_communications/communications_history/locales/manager_communications_campaigns_hi.json';
import managerCommunicationsNavHi from '@/app/frontend_manager/manager_communications/locales/manager_communications_navigation_hi.json';
import managerNotificationsInboxHi from '@/app/frontend_manager/manager_communications/notifications_inbox/locales/manager_notifications_inbox_hi.json';
import managerBusinessSettingsHi from '@/app/frontend_manager/manager_dashboard/business_settings/locales/manager_business_settings_hi.json';
import managerDashboardOverviewHi from '@/app/frontend_manager/manager_dashboard/dashboard_overview/locales/manager_dashboard_overview_hi.json';
import managerProfileAndSecurityHi from '@/app/frontend_manager/manager_dashboard/profile_and_security/locales/manager_profile_and_security_hi.json';
import managerExpenseRegisterHi from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/locales/manager_expense_register_and_reporting_hi.json';
import managerFinancePaymentsHi from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/locales/manager_finance_payments_and_summary_hi.json';
import managerFinanceNavHi from '@/app/frontend_manager/manager_finance_expenses/locales/manager_finance_expenses_navigation_hi.json';
import managerGrievanceResolutionHi from '@/app/frontend_manager/manager_grievances/grievance_resolution/locales/manager_grievance_resolution_hi.json';
import managerSupportTicketsHi from '@/app/frontend_manager/manager_help_support/support_tickets/locales/manager_support_tickets_hi.json';
import managerInfrastructureHi from '@/app/frontend_manager/manager_infrastructure/locales/manager_infrastructure_hi.json';
import managerMocksHi from '@/app/frontend_manager/manager_infrastructure/mocks/manager_mocks_hi.json';
import managerInquiriesPipelineHi from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/locales/manager_inquiries_pipeline_hi.json';
import managerMaintenanceRequestsHi from '@/app/frontend_manager/manager_maintenance/maintenance_requests/locales/manager_maintenance_requests_hi.json';
import managerMembersDirectoryHi from '@/app/frontend_manager/manager_members/members_directory/locales/manager_members_directory_hi.json';
import managerMembershipLifecycleHi from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/locales/manager_membership_lifecycle_hi.json';
import managerNavigationHi from '@/app/frontend_manager/manager_navigation/locales/manager_navigation_hi.json';
import managerReportsReferralsNavHi from '@/app/frontend_manager/manager_reports_referrals/locales/manager_reports_referrals_navigation_hi.json';
import managerReferralsRewardsHi from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/locales/manager_referrals_rewards_hi.json';
import managerReportsOverviewHi from '@/app/frontend_manager/manager_reports_referrals/reports_overview/locales/manager_reports_overview_hi.json';
import managerSalesBillingNavHi from '@/app/frontend_manager/manager_sales_billing/locales/manager_sales_billing_navigation_hi.json';
import managerSalesOverviewHi from '@/app/frontend_manager/manager_sales_billing/sales_overview/locales/manager_sales_overview_hi.json';
import managerStoreOrdersHi from '@/app/frontend_manager/manager_sales_billing/store_order_management/locales/manager_store_products_hi.json';
import managerStorePosHi from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/locales/manager_store_products_hi.json';
import managerStoreProductsCatalogHi from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/locales/manager_store_products_hi.json';
import managerScheduleNavHi from '@/app/frontend_manager/manager_schedule_personal_training/locales/manager_schedule_personal_training_navigation_hi.json';
import managerPtAssignmentsHi from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/locales/manager_pt_assignments_hi.json';
import managerTrainerScheduleHi from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/locales/manager_trainer_schedule_hi.json';
import managerStaffHrNavHi from '@/app/frontend_manager/manager_staff_hr/locales/manager_staff_hr_navigation_hi.json';
import managerStaffPayrollHi from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/locales/manager_staff_payroll_and_attendance_hi.json';
import managerStaffDirectoryHi from '@/app/frontend_manager/manager_staff_hr/staff_directory/locales/manager_staff_payroll_and_attendance_hi.json';
import managerAssignedWorkoutsHi from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/locales/manager_workout_plans_hi.json';
import managerExerciseLibraryHi from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/locales/manager_workout_plans_hi.json';
import managerLibraryDietPlansHi from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/locales/manager_library_diet_plans_hi.json';
import managerWorkoutDietNavHi from '@/app/frontend_manager/manager_workout_diet_library/locales/manager_workout_diet_library_navigation_hi.json';
import managerWorkoutPlanManagementHi from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/locales/manager_workout_plans_hi.json';
import superadminAccountProfileHi from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/locales/superadmin_account_profile_overview_hi.json';
import superadminAccountSecurityHi from '@/app/frontend_superadmin/superadmin_account/account_security/locales/account_security_hi.json';
import superadminAffiliatesManagementHi from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/locales/superadmin_affiliates_management_hi.json';
import superadminAffiliatesPayoutHi from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/locales/affiliates_payout_history_hi.json';
import superadminAnalyticsDashboardHi from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/locales/superadmin_analytics_dashboard_hi.json';
import superadminAnalyticsCancellationsHi from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/locales/analytics_reports_cancellations_hi.json';
import superadminAnalyticsReportsCenterHi from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/locales/superadmin_analytics_reports_center_hi.json';
import superadminAnalyticsHealthHi from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/locales/analytics_reports_health_hi.json';
import superadminAuditComplianceDashboardHi from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/locales/superadmin_audit_compliance_dashboard_hi.json';
import superadminAuditComplianceGlobalAuditHi from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/locales/superadmin_audit_compliance_global_audit_overview_hi.json';
import superadminBillingCouponsHi from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/locales/superadmin_billing_coupons_management_hi.json';
import superadminBillingInvoicesHi from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/locales/superadmin_billing_invoices_management_hi.json';
import superadminBillingPlansHi from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/locales/superadmin_billing_plans_management_hi.json';
import superadminBillingUsageMetersHi from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/locales/superadmin_billing_usage_meters_dashboard_hi.json';
import superadminCommunicationBroadcastsHi from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/locales/superadmin_communication_broadcasts_campaigns_hi.json';
import superadminCommunicationMessagingHi from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/locales/superadmin_communication_messaging_center_hi.json';
import superadminCommunicationNotificationsHi from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/locales/superadmin_communication_notifications_hi.json';
import superadminDashboardOverviewHi from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/locales/superadmin_dashboard_overview_hi.json';
import superadminGymsDetailHi from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/locales/superadmin_gyms_detail_hi.json';
import superadminGymsDirectoryHi from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/locales/superadmin_gyms_directory_hi.json';
import superadminPlatformFeaturesHi from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/locales/superadmin_platform_configuration_features_management_hi.json';
import superadminPlatformIntegrationsHi from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/locales/superadmin_platform_configuration_integrations_management_hi.json';
import superadminPlatformReleaseNotesHi from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/locales/platform_configuration_release_notes_hi.json';
import superadminPlatformSettingsGeneralHi from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/locales/superadmin_platform_configuration_settings_general_hi.json';
import superadminPlatformWhiteLabelingHi from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/locales/superadmin_platform_configuration_white_labeling_settings_hi.json';
import superadminPlatformShellLayoutHi from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_hi.json';
import superadminPlatformShellNavHi from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/locales/superadmin_platform_shell_navigation_hi.json';
import superadminSupportTicketsHi from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/locales/superadmin_support_tickets_management_hi.json';
import superadminSystemOpsBackupsHi from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/locales/superadmin_system_ops_backups_hi.json';
import superadminSystemOpsCacheHi from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/locales/superadmin_system_ops_cache_management_hi.json';
import superadminSystemOpsInfrastructureHi from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/locales/superadmin_system_ops_infrastructure_hi.json';
import superadminSystemOpsJobsHi from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/locales/superadmin_system_ops_jobs_hi.json';
import superadminSystemOpsMigrationsHi from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/locales/superadmin_system_ops_migrations_hi.json';
import superadminSystemOpsOverviewHi from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/locales/superadmin_system_ops_hi.json';
import superadminTeamManagementHi from '@/app/frontend_superadmin/superadmin_team/team_management/locales/superadmin_team_management_hi.json';

const allSources: LocaleMessages[] = [
  authLoginHi,
  authPasswordResetHi,
  memberDashboardOverviewHi,
  memberNavigationHi,
  memberMembershipOverviewHi,
  memberAttendanceHistoryHi,
  memberBookingsOverviewHi,
  memberPaymentsHistoryHi,
  memberProfileSettingsHi,
  publicLandingHi,
  trainerNavigationHi,
  trainerDashboardOverviewHi,
  trainerAccountNotificationsHi,
  trainerAccountProfileHi,
  trainerAccountSecurityHi,
  trainerDietHi,
  trainerExerciseHi,
  trainerIndividualProgressHi,
  trainerProgressComparisonHi,
  trainerSessionsHi,
  trainerWorkoutPlansHi,
  trainerEarningsHi,
  trainerMembersHi,
  trainerNotesHi,
  trainerLeaveRequestsHi,
  trainerMemberAttendanceHi,
  trainerAttendanceHi,
  trainerWeeklyAvailabilityHi,
  adminAttendanceDashboardHi,
  adminAttendanceReportsHi,
  adminBillingCouponsHi,
  adminBillingPlansHi,
  adminBillingSubscriptionsHi,
  adminBillingInvoicesHi,
  adminBillingPaymentMethodsHi,
  adminBillingSubscriptionPlansHi,
  adminBillingUsageHi,
  adminCommunicationNoticesHi,
  adminCommunicationNotificationsHi,
  adminCommunicationWhatsappHi,
  adminDashboardOverviewHi,
  adminDataExportHi,
  adminFinanceBranchPnLHi,
  adminFinanceExpensesHi,
  adminFinancePaymentsHi,
  adminFinancePayoutsHi,
  adminFinancePayrollHi,
  adminFinancePayrollReportHi,
  adminFinancePlanRevenueHi,
  adminFinancePnLReportHi,
  adminFinanceRevenueReportHi,
  adminFinanceSalaryAdvanceHi,
  adminFinanceStaffDuesHi,
  adminFinanceStaffLedgerHi,
  adminFinanceSummaryHi,
  adminGymsBranchesHi,
  adminGymsComparisonHi,
  adminGymsHealthAlertsHi,
  adminHrPerformanceHi,
  adminHrStaffHi,
  adminMembersBlacklistHi,
  adminMembersDirectoryHi,
  adminNavigationHi,
  adminNavigationLayoutHi,
  adminProfileOverviewHi,
  adminReportsCrossDomainHi,
  adminSalesMembershipsHi,
  adminSalesGrowthReportHi,
  adminSalesMembershipReportHi,
  adminSalesOverviewHi,
  adminSalesPendingPaymentsHi,
  adminSalesStoreSalesHi,
  adminSecurityAuditLogsHi,
  adminSecurityPermissionsHi,
  adminSettingsManagementHi,
  managerAttendanceTrackingHi,
  managerCommunicationsAutomationsHi,
  managerCommunicationsChurnRecoveryHi,
  managerCommunicationsComposeHi,
  managerCommunicationsHistoryHi,
  managerCommunicationsNavHi,
  managerNotificationsInboxHi,
  managerBusinessSettingsHi,
  managerDashboardOverviewHi,
  managerProfileAndSecurityHi,
  managerExpenseRegisterHi,
  managerFinancePaymentsHi,
  managerFinanceNavHi,
  managerGrievanceResolutionHi,
  managerSupportTicketsHi,
  managerInfrastructureHi,
  managerMocksHi,
  managerInquiriesPipelineHi,
  managerMaintenanceRequestsHi,
  managerMembersDirectoryHi,
  managerMembershipLifecycleHi,
  managerNavigationHi,
  managerReportsReferralsNavHi,
  managerReferralsRewardsHi,
  managerReportsOverviewHi,
  managerSalesBillingNavHi,
  managerSalesOverviewHi,
  managerStoreOrdersHi,
  managerStorePosHi,
  managerStoreProductsCatalogHi,
  managerScheduleNavHi,
  managerPtAssignmentsHi,
  managerTrainerScheduleHi,
  managerStaffHrNavHi,
  managerStaffPayrollHi,
  managerStaffDirectoryHi,
  managerAssignedWorkoutsHi,
  managerExerciseLibraryHi,
  managerLibraryDietPlansHi,
  managerWorkoutDietNavHi,
  managerWorkoutPlanManagementHi,
  superadminAccountProfileHi,
  superadminAccountSecurityHi,
  superadminAffiliatesManagementHi,
  superadminAffiliatesPayoutHi,
  superadminAnalyticsDashboardHi,
  superadminAnalyticsCancellationsHi,
  superadminAnalyticsReportsCenterHi,
  superadminAnalyticsHealthHi,
  superadminAuditComplianceDashboardHi,
  superadminAuditComplianceGlobalAuditHi,
  superadminBillingCouponsHi,
  superadminBillingInvoicesHi,
  superadminBillingPlansHi,
  superadminBillingUsageMetersHi,
  superadminCommunicationBroadcastsHi,
  superadminCommunicationMessagingHi,
  superadminCommunicationNotificationsHi,
  superadminDashboardOverviewHi,
  superadminGymsDetailHi,
  superadminGymsDirectoryHi,
  superadminPlatformFeaturesHi,
  superadminPlatformIntegrationsHi,
  superadminPlatformReleaseNotesHi,
  superadminPlatformSettingsGeneralHi,
  superadminPlatformWhiteLabelingHi,
  superadminPlatformShellLayoutHi,
  superadminPlatformShellNavHi,
  superadminSupportTicketsHi,
  superadminSystemOpsBackupsHi,
  superadminSystemOpsCacheHi,
  superadminSystemOpsInfrastructureHi,
  superadminSystemOpsJobsHi,
  superadminSystemOpsMigrationsHi,
  superadminSystemOpsOverviewHi,
  superadminTeamManagementHi,
];

export const hindiMessages = mergeLocaleSources([{
  host_session: { logout_failed: 'साइन आउट की पुष्टि नहीं हो सकी। कृपया फिर से प्रयास करें।', retry: 'फिर से प्रयास करें' },
}, ...allSources]);
