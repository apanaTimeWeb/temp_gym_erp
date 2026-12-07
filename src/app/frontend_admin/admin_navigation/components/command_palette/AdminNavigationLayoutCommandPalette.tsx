"use client";
// RESPONSIBILITY: Provides the authenticated Admin command palette (Ctrl+K) for navigating to role-owned routes without owning business data.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/components/command_palette/AdminNavigationLayoutCommandPalette.tsx)

import type { AdminCommandPaletteItem } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutCommandPaletteItemTypes';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState, useId } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useAdminNavigationLayoutDialogAccessibility } from '@/app/frontend_admin/admin_navigation/hooks/useAdminNavigationLayoutDialogAccessibility';
import { ADMIN_NAV_GROUPS } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';
import styles from '@/app/frontend_admin/admin_navigation/components/command_palette/AdminNavigationLayoutCommandPalette.module.css';


const ADMIN_COMMAND_PALETTE_LEAF_ITEMS: readonly AdminCommandPaletteItem[] = [
  { groupKey: 'operations', labelKey: 'membersDirectory', labelTranslationKey: 'admin_navigation.AdminNavigation.membersTabs.directory', href: '/frontend_admin/admin_members/members_directory' },
  { groupKey: 'operations', labelKey: 'membersBlacklist', labelTranslationKey: 'admin_navigation.AdminNavigation.membersTabs.blacklist', href: '/frontend_admin/admin_members/members_blacklist_management' },
  { groupKey: 'operations', labelKey: 'attendanceDashboard', labelTranslationKey: 'admin_navigation.AdminNavigation.attendanceTabs.dashboard', href: '/frontend_admin/admin_attendance/attendance_dashboard' },
  { groupKey: 'operations', labelKey: 'attendanceReports', labelTranslationKey: 'admin_navigation.AdminNavigation.attendanceTabs.reports', href: '/frontend_admin/admin_attendance/attendance_reports' },
  { groupKey: 'operations', labelKey: 'salesOverview', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.overview', href: '/frontend_admin/admin_sales/sales_overview' },
  { groupKey: 'operations', labelKey: 'salesMembershipReport', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.membershipReport', href: '/frontend_admin/admin_sales/sales_membership_report' },
  { groupKey: 'operations', labelKey: 'salesMembershipGrowth', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.membershipGrowthReport', href: '/frontend_admin/admin_sales/sales_membership_growth_report' },
  { groupKey: 'operations', labelKey: 'salesMemberships', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.allMemberships', href: '/frontend_admin/admin_sales/sales_memberships' },
  { groupKey: 'operations', labelKey: 'salesStoreSales', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.storeSales', href: '/frontend_admin/admin_sales/sales_store_sales' },
  { groupKey: 'operations', labelKey: 'salesPendingPayments', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.pendingPayments', href: '/frontend_admin/admin_sales/sales_pending_payments' },
  { groupKey: 'operations', labelKey: 'gymsBranches', labelTranslationKey: 'admin_navigation.AdminRouteHeaders.route_admin_branches_title', href: '/frontend_admin/admin_gyms/gyms_branches_directory' },
  { groupKey: 'operations', labelKey: 'gymsComparison', labelTranslationKey: 'admin_navigation.AdminRouteHeaders.route_admin_gyms_comparison_title', href: '/frontend_admin/admin_gyms/gyms_comparison' },
  { groupKey: 'operations', labelKey: 'gymsHealthAlerts', labelTranslationKey: 'admin_navigation.AdminRouteHeaders.route_admin_gym_health_alerts_title', href: '/frontend_admin/admin_gyms/gyms_health_alerts_monitoring' },
  { groupKey: 'financeBilling', labelKey: 'billingPlansCatalog', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.plansCatalog', href: '/frontend_admin/admin_billing/billing_plans_catalog' },
  { groupKey: 'financeBilling', labelKey: 'billingCoupons', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.coupons', href: '/frontend_admin/admin_billing/billing_coupons_management' },
  { groupKey: 'financeBilling', labelKey: 'billingSubscriptionsOverview', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.subscriptionsOverview', href: '/frontend_admin/admin_billing/billing_subscriptions_overview' },
  { groupKey: 'financeBilling', labelKey: 'billingSubscriptionPlans', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.subscriptionPlans', href: '/frontend_admin/admin_billing/billing_subscription_plans' },
  { groupKey: 'financeBilling', labelKey: 'billingSubscriptionInvoices', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.subscriptionInvoices', href: '/frontend_admin/admin_billing/billing_subscription_invoices' },
  { groupKey: 'financeBilling', labelKey: 'billingSubscriptionPaymentMethods', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.subscriptionPaymentMethods', href: '/frontend_admin/admin_billing/billing_subscription_payment_methods' },
  { groupKey: 'financeBilling', labelKey: 'billingUsageAnalytics', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.usageAnalytics', href: '/frontend_admin/admin_billing/billing_usage_analytics' },
  { groupKey: 'financeBilling', labelKey: 'financePayments', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.payments', href: '/frontend_admin/admin_finance/finance_payments' },
  { groupKey: 'financeBilling', labelKey: 'financeExpenses', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.expenses', href: '/frontend_admin/admin_finance/finance_expenses' },
  { groupKey: 'financeBilling', labelKey: 'financeSummary', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.summary', href: '/frontend_admin/admin_finance/finance_summary' },
  { groupKey: 'financeBilling', labelKey: 'financePayouts', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.payouts', href: '/frontend_admin/admin_finance/finance_payouts_management' },
  { groupKey: 'financeBilling', labelKey: 'financePayroll', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.payroll', href: '/frontend_admin/admin_finance/finance_payroll_management' },
  { groupKey: 'financeBilling', labelKey: 'financeSalaryAdvances', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.salaryAdvances', href: '/frontend_admin/admin_finance/finance_salary_advance_management' },
  { groupKey: 'financeBilling', labelKey: 'financeStaffDues', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.staffDues', href: '/frontend_admin/admin_finance/finance_staff_dues_management' },
  { groupKey: 'financeBilling', labelKey: 'financeStaffLedger', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.staffLedger', href: '/frontend_admin/admin_finance/finance_staff_ledger_management' },
  { groupKey: 'financeBilling', labelKey: 'financeBranchPnl', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.branchPnl', href: '/frontend_admin/admin_finance/finance_branch_profit_and_loss' },
  { groupKey: 'financeBilling', labelKey: 'financePlanRevenue', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.planRevenue', href: '/frontend_admin/admin_finance/finance_plan_revenue_analytics' },
  { groupKey: 'financeBilling', labelKey: 'financePnlReport', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.pnlReport', href: '/frontend_admin/admin_finance/finance_profit_and_loss_report' },
  { groupKey: 'financeBilling', labelKey: 'financeRevenueReport', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.revenueReport', href: '/frontend_admin/admin_finance/finance_revenue_report' },
  { groupKey: 'financeBilling', labelKey: 'financePayrollReport', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.payrollReport', href: '/frontend_admin/admin_finance/finance_payroll_report' },
  { groupKey: 'people', labelKey: 'hrStaff', labelTranslationKey: 'admin_navigation.AdminNavigation.hrTabs.staff', href: '/frontend_admin/admin_hr/hr_staff_management' },
  { groupKey: 'people', labelKey: 'hrPerformance', labelTranslationKey: 'admin_navigation.AdminNavigation.hrTabs.performance', href: '/frontend_admin/admin_hr/hr_performance_analytics' },
  { groupKey: 'communication', labelKey: 'communicationNotices', labelTranslationKey: 'admin_navigation.AdminNavigation.communicationTabs.notices', href: '/frontend_admin/admin_communication/communication_notices_and_announcements' },
  { groupKey: 'communication', labelKey: 'communicationWhatsapp', labelTranslationKey: 'admin_navigation.AdminNavigation.communicationTabs.whatsappCampaigns', href: '/frontend_admin/admin_communication/communication_whatsapp_campaigns' },
  { groupKey: 'communication', labelKey: 'communicationNotifications', labelTranslationKey: 'admin_navigation.AdminNavigation.communicationTabs.notifications', href: '/frontend_admin/admin_communication/communication_notifications_center' },
  { groupKey: 'accessControl', labelKey: 'securityPermissions', labelTranslationKey: 'admin_navigation.AdminNavigation.securityTabs.permissions', href: '/frontend_admin/admin_security/security_permissions_management' },
  { groupKey: 'accessControl', labelKey: 'securityAuditLogs', labelTranslationKey: 'admin_navigation.AdminNavigation.securityTabs.auditLogs', href: '/frontend_admin/admin_security/security_audit_logs_explorer' },
  { groupKey: 'system', labelKey: 'adminProfile', labelTranslationKey: 'admin_navigation.AdminRouteHeaders.route_admin_profile_title', href: '/frontend_admin/admin_profile/profile_overview' },
];

/** Renders the global Admin Ctrl+K command palette using role-owned navigation configuration only. */
export default function AdminNavigationLayoutCommandPalette() {
  const t = useTranslations();

  const router = useRouter();
  const [open, setOpen] = useState(false);
  const listboxId = useId();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLElement>(null);

  const getItemLabel = useCallback(
    (item: AdminCommandPaletteItem) =>
      item.labelTranslationKey ? t(item.labelTranslationKey) : t(`admin_navigation.AdminNavigation.items.${item.labelKey}`),
    [t],
  );

  const items = useMemo<AdminCommandPaletteItem[]>(() => [
    ...ADMIN_NAV_GROUPS.flatMap((group) => group.items.map((item) => ({
      groupKey: group.groupKey,
      labelKey: item.labelKey,
      href: item.href,
    }))),
    ...ADMIN_COMMAND_PALETTE_LEAF_ITEMS,
  ], []);
  const filtered = useMemo(
    () => items.filter((item) => `${t(`admin_navigation.AdminNavigation.groups.${item.groupKey}`)} ${getItemLabel(item)}`.toLowerCase().includes(query.trim().toLowerCase())),
    [getItemLabel, items, query, t],
  );

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
  }, []);


  useAdminNavigationLayoutDialogAccessibility({
    isOpen: open,
    containerRef: dialogRef,
    onClose: close,
  });

  // EFFECT: Registers the global keyboard and visible-trigger listener and manages palette navigation while open.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.type === 'keydown' && ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
        event.preventDefault();
        setOpen(true);
        return;
      }
      if (!open) return;
      if (event.key === 'Escape') {
        close();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((current) => Math.min(current + 1, Math.max(filtered.length - 1, 0)));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((current) => Math.max(current - 1, 0));
        return;
      }
      if (event.key === 'Enter') {
        const activeItem = filtered[activeIndex];
        if (!activeItem) return;
        router.push(activeItem.href);
        close();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const handleVisibleTrigger = () => setOpen(true);
    window.addEventListener('open-admin-command-palette', handleVisibleTrigger);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('open-admin-command-palette', handleVisibleTrigger); };
  }, [activeIndex, close, filtered, open, router]);

  // EFFECT: Keeps the active result index valid when filtering changes the available command list.
  useEffect(() => {
    if (activeIndex > Math.max(filtered.length - 1, 0)) setActiveIndex(0);
  }, [activeIndex, filtered.length]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-overlay-backdrop p-3 overflow-y-auto"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
     data-testid="admin_navigation-admin-command-palette-control">
      <section
        ref={dialogRef}
        className={`${styles.palette} my-auto overflow-hidden rounded-2xl border border-orange-500/35 bg-card dark:bg-[#0E1526]/98 shadow-dialog`}
        role="dialog"
        aria-modal="true"
        aria-label={t('admin_navigation.components/admin_layout_command_palette.text_7b6b539e73')}
        data-testid="admin_navigation-admin-command-palette-control-2"
      >
        <div className="flex items-center gap-3 border-b border-border bg-input px-4 py-3">
          <Search size={18} strokeWidth={2} aria-hidden="true" className="shrink-0 text-primary" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('admin_navigation.components/admin_layout_command_palette.text_d9150f4eca')}
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls={listboxId}
            aria-activedescendant={filtered[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined}
            aria-label={t('admin_navigation.components/admin_layout_command_palette.text_0ddc47f0e6')}
            className="min-h-11 min-w-0 flex-1 bg-transparent text-text-primary outline-none placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out"
            data-testid="admin_navigation-admin-command-palette-search"
          />
          <kbd className="rounded-md border border-border bg-card px-2 py-1 text-xs text-secondary">{t('admin_navigation.components/admin_layout_command_palette.text_1f7a4f9e2f')}</kbd>
        </div>
        <div className={`${styles.results} overflow-y-auto p-2`} id={listboxId} role="listbox" aria-label={t('admin_navigation.components/admin_layout_command_palette.text_414cb17461')} data-testid="admin_navigation-admin-command-palette-control-3">
          {filtered.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm text-secondary">{t('admin_navigation.components/admin_layout_command_palette.text_a68d28f1ee')}</div>
          ) : filtered.map((item, index) => (
            <div
              key={`${item.groupKey}-${item.href}`}
              id={`${listboxId}-option-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                router.push(item.href);
                close();
              }}
              className={`min-w-11 flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm motion-safe:transition-colors motion-safe:duration-base ${index === activeIndex ? 'bg-orange-500/15 text-text-primary border border-orange-500/35' : 'text-secondary hover:bg-surface-hover hover:text-text-primary border border-transparent'}`}
              data-testid={`admin_navigation-admin-command-palette-result-${index}`}>
              <span>{getItemLabel(item)}</span>
              <span className="text-xs text-secondary">{t(`admin_navigation.AdminNavigation.groups.${item.groupKey}`)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
