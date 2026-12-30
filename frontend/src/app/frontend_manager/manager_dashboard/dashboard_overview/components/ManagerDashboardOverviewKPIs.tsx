// RESPONSIBILITY: Renders ManagerDashboardOverviewKPIs's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import { Users, IndianRupee, TrendingUp, AlertCircle, CheckCircle, Clock, UserCheck, ShoppingCart, Snowflake, TrendingDown, Target } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import ManagerStatCard from '@/components/ui/manager_stat_card/ManagerStatCard';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';

import { useDashboardStatsQuery } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';
import { useManagerDashboardOverviewUrlState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewUrlState';
import {
  ManagerDashboardOverviewFormatCurrency,
  ManagerDashboardOverviewFormatKpi,
  ManagerDashboardOverviewFormatPercent,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewFormatters';

/** @description Renders all dashboard KPI summary cards using URL-backed timeframe filters and localized Intl formatters. @dependencies Dashboard query/URL hooks, ManagerStatCard, and currency/KPI formatters. @edge-case Falls back cleanly when optional sub-metrics are omitted without inventing synthetic averages. */
export default function ManagerDashboardOverviewKPIs() {
  const t = useTranslations('MANAGER_DASHBOARD');
  const locale = useLocale();

  const { range, startDate, endDate } = useManagerDashboardOverviewUrlState();
  const { data: stats } = useDashboardStatsQuery({
    range,
    ...(range === 'custom' && startDate ? { startDate } : {}),
    ...(range === 'custom' && endDate ? { endDate } : {}),
  });

  if (!stats) return null;
  const s = stats;

  const timeLabel = (() => {
    if (range === 'weekly') return t('TEXT_TIME_WEEK');
    if (range === 'last_month') return t('TEXT_TIME_LAST_MONTH');
    if (range === 'last_3_months') return t('TEXT_TIME_LAST_3_MONTHS');
    if (range === 'yearly' || range === 'this_year') return t('TEXT_TIME_YEAR');
    if (range === 'custom') return t('TEXT_TIME_SELECTED');
    return t('TEXT_TIME_MONTH');
  })();

  const inqLabel = (() => {
    if (range === 'weekly') return t('TEXT_INQUIRIES_WEEK');
    if (range === 'last_month') return t('TEXT_INQUIRIES_LAST_MONTH');
    if (range === 'last_3_months') return t('TEXT_INQUIRIES_LAST_3_MONTHS');
    if (range === 'yearly' || range === 'this_year') return t('TEXT_INQUIRIES_YEAR');
    if (range === 'custom') return t('TEXT_INQUIRIES_CUSTOM');
    return t('TEXT_INQUIRIES_MONTH');
  })();

  const collectionTitle = (() => {
    if (range === 'this_month') return t('TEXT_COLLECTION_THIS_MONTH');
    if (range === 'last_month') return t('TEXT_COLLECTION_LAST_MONTH');
    if (range === 'last_3_months') return t('TEXT_COLLECTION_LAST_3M');
    if (range === 'this_year' || range === 'yearly') return t('TEXT_COLLECTION_ANNUAL');
    if (range === 'weekly') return t('TEXT_COLLECTION_WEEKLY');
    return t('COPY_TODAY_S_COLLECTION_2');
  })();

  const collectionSubtitle = (() => {
    if (range === 'this_month') return t('TEXT_TOTAL_THIS_MONTH');
    if (range === 'last_month') return t('TEXT_TOTAL_LAST_MONTH');
    if (range === 'last_3_months') return t('TEXT_TOTAL_LAST_3M');
    if (range === 'this_year' || range === 'yearly') return t('TEXT_TOTAL_FULL_YEAR');
    if (range === 'weekly') return t('TEXT_TOTAL_7_DAYS');
    return t('COPY_DAILY_REVENUE');
  })();

  const attendanceTitle = (() => {
    if (range === 'last_month') return t('TEXT_ATTENDANCE_LAST_MONTH');
    if (range === 'last_3_months') return t('TEXT_ATTENDANCE_LAST_3M');
    if (range === 'this_year' || range === 'yearly') return t('TEXT_ATTENDANCE_ANNUAL');
    if (range === 'weekly') return t('TEXT_ATTENDANCE_WEEKLY');
    return t('COPY_TODAY_S_ATTENDANCE');
  })();

  const attendanceSubtitle = range === 'last_month' || range === 'last_3_months' || range === 'this_year' || range === 'yearly' || range === 'weekly'
    ? timeLabel
    : t('COPY_CHECKED');

  const collectionValue = range === 'this_month' || range === 'last_month'
    ? s.monthlyRevenue
    : range === 'this_year' || range === 'yearly'
      ? s.totalRevenue
      : s.todayCollection;

  return (
    <>
      <div className="manager-kpi-grid">
        <ManagerStatCard
          title={t('COPY_MEMBER')}
          value={ManagerDashboardOverviewFormatKpi(s.activeMembers, locale)}
          change={t('TEXT_OF_TOTAL', { value: s.totalMembers ? Math.round((s.activeMembers / s.totalMembers) * 100) : 0 })}
          changeType="neutral"
          icon={Users}
          iconBg="bg-info-bg"
          iconColor="text-info-text"
          href="/frontend_manager/manager_members/members_directory"
        />
        <ManagerStatCard
          title={collectionTitle}
          value={ManagerDashboardOverviewFormatCurrency(collectionValue, ManagerEnvConfig.currencyCode, locale)}
          change={collectionSubtitle}
          changeType="up"
          icon={IndianRupee}
          iconBg="bg-success-bg"
          iconColor="text-success-text"
          href="/frontend_manager/manager_finance_expenses/finance_payments_and_summary"
        />
        <ManagerStatCard
          title={t('COPY_TRAINER_ATTENDANCE')}
          value={s.trainerAttendance ? `${s.trainerAttendance.present}/${s.trainerAttendance.total}` : '0/0'}
          change={t('COPY_PRESENT_TODAY')}
          changeType="neutral"
          icon={UserCheck}
          iconBg="bg-warning-bg"
          iconColor="text-warning-text"
          href="/frontend_manager/manager_attendance/attendance_tracking?tab=Trainer+Attendance"
        />
        <ManagerStatCard
          title={t('COPY_PENDING_DUES_1')}
          value={ManagerDashboardOverviewFormatCurrency(s.pendingPayments, ManagerEnvConfig.currencyCode, locale)}
          change={t('TEXT_PENDING_MEMBERS', { value: s.membersByStatus?.pending || 0 })}
          changeType="down"
          icon={AlertCircle}
          iconBg="bg-danger-bg"
          iconColor="text-danger-text"
          href="/frontend_manager/manager_finance_expenses/finance_payments_and_summary"
        />
      </div>

      <div className="manager-kpi-grid mt-6">
        <ManagerStatCard
          title={t('COPY_NEW_REGISTRATIONS')}
          value={ManagerDashboardOverviewFormatKpi(s.newMembersThisMonth, locale)}
          change={timeLabel}
          changeType="up"
          icon={TrendingUp}
          iconBg="bg-primary-subtle"
          iconColor="text-primary-text"
          href="/frontend_manager/manager_members/members_directory"
        />
        <ManagerStatCard
          title={attendanceTitle}
          value={s.todayAttendance ? ManagerDashboardOverviewFormatKpi(s.todayAttendance, locale) : '0'}
          change={attendanceSubtitle}
          changeType="neutral"
          icon={Clock}
          iconBg="bg-warning-bg"
          iconColor="text-warning-text"
          href="/frontend_manager/manager_attendance/attendance_tracking?tab=Member+Attendance"
        />
        <ManagerStatCard
          title={t('COPY_STORE_PRODUCTS')}
          value={ManagerDashboardOverviewFormatKpi(s.totalProducts, locale)}
          change={s.lowStockCount > 0 ? t('TEXT_LOW_STOCK', { value: s.lowStockCount }) : t('TEXT_ALL_STOCKED')}
          changeType={s.lowStockCount > 0 ? 'down' : 'up'}
          icon={ShoppingCart}
          iconBg="bg-info-bg"
          iconColor="text-info-text"
          href="/frontend_manager/manager_sales_billing/store_products_catalog"
        />
        <ManagerStatCard
          title={inqLabel}
          value={ManagerDashboardOverviewFormatKpi(s.newInquiries, locale)}
          change={t('TEXT_TOTAL_INQUIRIES', { value: s.totalInquiries })}
          changeType="up"
          icon={CheckCircle}
          iconBg="bg-success-bg"
          iconColor="text-success-text"
          href="/frontend_manager/manager_inquiries_crm/inquiries_pipeline"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mt-5">
        <ManagerStatCard
          title={t('COPY_TODAY_S_COLLECTION_1')}
          value={ManagerDashboardOverviewFormatCurrency(s.todayCollection || 0, ManagerEnvConfig.currencyCode, locale)}
          change={t('COPY_DAILY_REVENUE')}
          changeType="up"
          icon={IndianRupee}
          iconBg="bg-success-bg"
          iconColor="text-success-text"
          href="/frontend_manager/manager_sales_billing/sales_overview"
        />
        <ManagerStatCard
          title={t('COPY_REVENUE_GROWTH')}
          value={ManagerDashboardOverviewFormatPercent(s.revenueGrowthPercent || 0, locale)}
          change={t('COPY_MOM_CHANGE')}
          changeType={(s.revenueGrowthPercent || 0) >= 0 ? 'up' : 'down'}
          icon={(s.revenueGrowthPercent || 0) >= 0 ? TrendingUp : TrendingDown}
          iconBg={(s.revenueGrowthPercent || 0) >= 0 ? 'bg-success-bg' : 'bg-danger-bg'}
          iconColor={(s.revenueGrowthPercent || 0) >= 0 ? 'text-success-text' : 'text-danger-text'}
          href="/frontend_manager/manager_reports_referrals/reports_overview"
        />
        <ManagerStatCard
          title={t('COPY_PT_REVENUE')}
          value={ManagerDashboardOverviewFormatCurrency(s.totalPTRevenue || 0, ManagerEnvConfig.currencyCode, locale)}
          change={timeLabel}
          changeType="neutral"
          icon={Target}
          iconBg="bg-info-bg"
          iconColor="text-info-text"
          href="/frontend_manager/manager_schedule_personal_training/pt_assignments"
        />
        <ManagerStatCard
          title={t('COPY_FROZEN_MEMBERSHIPS')}
          value={ManagerDashboardOverviewFormatKpi(s.frozenMembershipsCount || 0, locale)}
          change={t('COPY_CURRENTLY_HOLD')}
          changeType="neutral"
          icon={Snowflake}
          iconBg="bg-primary-subtle"
          iconColor="text-primary-text"
          href="/frontend_manager/manager_membership_plans/membership_lifecycle?view=MEMBERSHIP_FREEZE"
        />
        <ManagerStatCard
          title={t('COPY_MEMBERS_LOST')}
          value={ManagerDashboardOverviewFormatPercent(s.churnRate || 0, locale)}
          change={timeLabel}
          changeType={(s.churnRate || 0) > 5 ? 'down' : 'neutral'}
          icon={AlertCircle}
          iconBg={(s.churnRate || 0) > 5 ? 'bg-danger-bg' : 'bg-warning-bg'}
          iconColor={(s.churnRate || 0) > 5 ? 'text-danger-text' : 'text-warning-text'}
          href="/frontend_manager/manager_communications/communications_churn_recovery"
        />
      </div>
    </>
  );
}
