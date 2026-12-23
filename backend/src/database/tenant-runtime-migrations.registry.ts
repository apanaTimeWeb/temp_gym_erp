// RESPONSIBILITY: Explicit chronological ordered host registry for ALL TENANT_DB migrations (Rule 24A).
// FLOW: Host composition layer (AppModule & scripts/run-migrations.ts) -> aggregates pure core + all TENANT_DB feature migrations.

import { TENANT_RUNTIME_MIGRATIONS as CORE_TENANT_MIGRATIONS } from '@/core/database/tenant-runtime-migrations.registry';

import { AdminAttendanceCreateAttendanceRecordsTable1766478840000 } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-migrations/1766478840000-AdminAttendance-CreateAttendanceRecordsTable';
import { AdminBillingCouponsCreateCouponsTables1766478720000 } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-migrations/1766478720000-AdminBillingCoupons-CreateCouponsTables';
import { AdminBillingPlansCreateMembershipPlansTable1766478660000 } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-migrations/1766478660000-AdminBillingPlans-CreateMembershipPlansTable';
import { AdminBillingPayMethodsCreatePayMethodsTable1766478780000 } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-migrations/1766478780000-AdminBillingPayMethods-CreatePayMethodsTable';
import { AdminCommNoticesCreateAnnouncementsTable1766479380000 } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-migrations/1766479380000-AdminCommNotices-CreateAnnouncementsTable';
import { AdminCommNotifsCreateNotificationsTable1766479440000 } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-migrations/1766479440000-AdminCommNotifs-CreateNotificationsTable';
import { AdminCommCampaignsCreateCampaignTables1766479500000 } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-migrations/1766479500000-AdminCommCampaigns-CreateCampaignTables';
import { AdminDataExportCreateExportRequestsTable1766479560000 } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-migrations/1766479560000-AdminDataExport-CreateExportRequestsTable';
import { AdminFinanceExpensesCreateExpensesTable1766479020000 } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-migrations/1766479020000-AdminFinanceExpenses-CreateExpensesTable';
import { AdminFinancePaymentsCreatePaymentTables1766478960000 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1766478960000-AdminFinancePayments-CreatePaymentTables';
import { AdminFinancePayoutsCreatePayoutsTable1766479080000 } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-migrations/1766479080000-AdminFinancePayouts-CreatePayoutsTable';
import { AdminFinancePayrollCreatePayrollsTable1766479140000 } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-migrations/1766479140000-AdminFinancePayroll-CreatePayrollsTable';
import { AdminFinanceAdvancesCreateSalaryAdvancesTable1766479200000 } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-migrations/1766479200000-AdminFinanceAdvances-CreateSalaryAdvancesTable';
import { AdminFinanceStaffDuesCreateStaffDuesTable1766479260000 } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-migrations/1766479260000-AdminFinanceStaffDues-CreateStaffDuesTable';
import { AdminFinanceLedgerCreateLedgerTables1766478900000 } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-migrations/1766478900000-AdminFinanceLedger-CreateLedgerTables';
import { AdminGymsBranchesCreateBranchesTable1766478300000 } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-migrations/1766478300000-AdminGymsBranches-CreateBranchesTable';
import { AdminGymsHealthCreateHealthAlertsTable1766479620000 } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-migrations/1766479620000-AdminGymsHealth-CreateHealthAlertsTable';
import { AdminHrStaffCreateStaffAndBranchStaff1766478480000 } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-migrations/1766478480000-AdminHrStaff-CreateStaffAndBranchStaff';
import { AdminMembersBlacklistCreateBlacklistTable1766478600000 } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-migrations/1766478600000-AdminMembersBlacklist-CreateBlacklistTable';
import { AdminMembersDirCreateMembersTable1766478540000 } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1766478540000-AdminMembersDir-CreateMembersTable';
import { AdminSalesOverviewCreateReferralSourcesTable1766479320000 } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-migrations/1766479320000-AdminSalesOverview-CreateReferralSourcesTable';
import { AdminSecurityPermsCreatePermOverridesTable1766478420000 } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-migrations/1766478420000-AdminSecurityPerms-CreatePermOverridesTable';
import { AdminSettingsCreateTenantSettingsTable1766478360000 } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-migrations/1766478360000-AdminSettings-CreateTenantSettingsTable';

/**
 * Authoritative host-level ordered TENANT_DB migrations registry (24 migrations so far; ZERO globs — Rule 24A).
 * Manager (E3) and Trainer (E4) migrations append below in strict chronological order.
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
] as const;
