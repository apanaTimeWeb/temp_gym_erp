// RESPONSIBILITY: Renders ManagerReportsOverviewTable's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useTranslations } from 'next-intl';

import { ManagerReportsOverviewAttendanceTable } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewAttendanceTable';
import { ManagerReportsOverviewExpensesTable } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewExpensesTable';
import { ManagerReportsOverviewMembersTable } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewMembersTable';
import { ManagerReportsOverviewRevenueTable } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewRevenueTable';
import { ManagerReportsOverviewTrainersTable } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewTrainersTable';
import { ManagerReportsOverviewBenchmarkingTable } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewBenchmarkingTable';
import { useManagerReportsOverviewLogic } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewLogic';
import type { ReportTab } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/types/manager_reports_overview.types';

const TAB_TITLE_KEY: Record<ReportTab, string> = {
  Revenue: 'TAB_REVENUE',
  Attendance: 'TAB_ATTENDANCE',
  Members: 'TAB_MEMBERS',
  Expenses: 'TAB_EXPENSES',
  Trainers: 'TAB_TRAINERS',
  Benchmarking: 'TAB_BENCHMARKING',
};

/** @description Renders the ManagerReportsOverviewTable component for its owning Manager frontend boundary. */
export default function ManagerReportsOverviewTable() {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');

  const { tab, summary } = useManagerReportsOverviewLogic();
  if (!summary) return null;

  if (tab === 'Benchmarking') {
    return <ManagerReportsOverviewBenchmarkingTable />;
  }

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-card">
      <div className="px-4 sm:px-5 py-3.5 border-b border-border bg-surface-highlight">
        <p className="text-sm font-bold text-text-primary">{t(TAB_TITLE_KEY[tab])} — {t("COPY_DATA")}</p>
      </div>
      <div className="overflow-x-auto">
        {tab === 'Revenue'    && <ManagerReportsOverviewRevenueTable    />}
        {tab === 'Attendance' && <ManagerReportsOverviewAttendanceTable />}
        {tab === 'Members'    && <ManagerReportsOverviewMembersTable    />}
        {tab === 'Expenses'   && <ManagerReportsOverviewExpensesTable   />}
        {tab === 'Trainers'   && <ManagerReportsOverviewTrainersTable   />}
      </div>
    </div>
  );
}
