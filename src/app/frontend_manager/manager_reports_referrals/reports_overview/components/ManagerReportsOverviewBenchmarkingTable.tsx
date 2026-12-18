// RESPONSIBILITY: Renders Branch Comparison performance table from live summary data.
'use client';

import { CheckCircle2, TrendingUp, AlertTriangle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import CopyButton from '@/components/ui/CopyButton';
import ManagerReportsOverviewEmptyState from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewEmptyState';
import { useManagerReportsOverviewLogic } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewLogic';
import { ManagerReportsOverviewFormatCurrency, ManagerReportsOverviewFormatNumber, ManagerReportsOverviewFormatPercent } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewFormatters';

const TABLE_COLUMN_COUNT = 6;

export function ManagerReportsOverviewBenchmarkingTable() {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');
  const locale = useLocale();
  const { summary } = useManagerReportsOverviewLogic();
  const rows = summary?.branchComparisons ?? [];
  const headers = [
    t('BENCHMARK_COL_BRANCH'),
    t('BENCHMARK_COL_MONTHLY_REVENUE'),
    t('BENCHMARK_COL_ACTIVE_MEMBERS'),
    t('BENCHMARK_COL_ATTENDANCE_RATE'),
    t('BENCHMARK_COL_TRAINER_UTILIZATION'),
    t('BENCHMARK_COL_NETWORK_STATUS'),
  ];

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-card">
      <div className="p-4 border-b border-border bg-overlay">
        <h3 className="text-sm font-bold text-text-primary">
          {t('BENCHMARK_TABLE_TITLE')}
        </h3>
        <p className="text-xs text-text-secondary mt-0.5">
          {t('BENCHMARK_TABLE_SUBTITLE')}
        </p>
      </div>

      <div role="region" tabIndex={0} aria-label={t('BENCHMARK_TABLE_TITLE')} className="max-h-96 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
        <ManagerInfrastructureResponsiveTable mobilePattern="horizontal-scroll" labels={headers}>
          <table className="w-full text-start border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border font-semibold text-text-secondary uppercase tracking-wider">
              <tr>
                {headers.map((h, idx) => (
                  <th
                    key={h}
                    className={`py-3 px-4 whitespace-nowrap ${
                      idx === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : ''
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT}>
                    <ManagerReportsOverviewEmptyState />
                  </td>
                </tr>
              ) : (
                rows.map((branch) => (
                  <tr
                    key={branch.gymBranch}
                    className={`hover:bg-surface-hover motion-safe:transition-colors group ${
                      branch.isCurrentBranch ? 'bg-surface-highlight font-medium' : ''
                    }`}
                  >
                    <td className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover border-e border-border py-3 px-4 text-text-primary whitespace-nowrap motion-safe:transition-colors">
                      <div className="flex items-center gap-2">
                        {branch.isCurrentBranch && <CheckCircle2 size={18} strokeWidth={2} className="text-primary shrink-0" aria-hidden="true" />}
                        <span>{branch.gymBranch}</span>
                        <CopyButton value={branch.gymBranch} />
                      </div>
                    </td>
                    <td className="py-3 px-4 font-bold text-text-primary whitespace-nowrap">
                      {ManagerReportsOverviewFormatCurrency(branch.monthlyRevenue, ManagerEnvConfig.currencyCode, locale)}
                    </td>
                    <td className="py-3 px-4 text-text-primary whitespace-nowrap">
                      {ManagerReportsOverviewFormatNumber(branch.activeMembers, locale)}
                    </td>
                    <td className="py-3 px-4 text-text-primary whitespace-nowrap">
                      {ManagerReportsOverviewFormatPercent(branch.attendanceRate, locale)}
                    </td>
                    <td className="py-3 px-4 text-text-primary whitespace-nowrap">
                      {ManagerReportsOverviewFormatPercent(branch.trainerUtilization, locale)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {branch.status === 'EXCELLING' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text">
                          <TrendingUp size={18} strokeWidth={2} aria-hidden="true" /> {t('BENCHMARK_STATUS_TOP_TIER')}
                        </span>
                      ) : branch.status === 'ON_TRACK' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text">
                          {t('BENCHMARK_STATUS_ON_TARGET')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text">
                          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" /> {t('BENCHMARK_STATUS_OPTIMIZATION')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ManagerInfrastructureResponsiveTable>
      </div>
    </div>
  );
}

export default ManagerReportsOverviewBenchmarkingTable;

