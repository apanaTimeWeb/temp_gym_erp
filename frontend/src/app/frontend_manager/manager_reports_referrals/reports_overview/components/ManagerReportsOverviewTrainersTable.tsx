// RESPONSIBILITY: Renders the Trainer Performance table for the Reports module; state remains in module-owned logic hook.
'use client';

import Link from 'next/link';
import { Star, Award, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import CopyButton from '@/components/ui/CopyButton';
import { MANAGER_REPORTS_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/config/manager_reports_overview.url_config';
import ManagerReportsOverviewEmptyState from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewEmptyState';
import { useManagerReportsOverviewLogic } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewLogic';
import { ManagerReportsOverviewFormatCurrency, ManagerReportsOverviewFormatDecimal, ManagerReportsOverviewFormatNumber, ManagerReportsOverviewFormatPercent } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewFormatters';

const TABLE_COLUMN_COUNT = 7;

export function ManagerReportsOverviewTrainersTable() {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');
  const locale = useLocale();
  const formatReportCurrency = (value: number) => ManagerReportsOverviewFormatCurrency(value, ManagerEnvConfig.currencyCode, locale);
  const { summary } = useManagerReportsOverviewLogic();
  const data = summary?.trainerPerformance ?? [];
  const headers = [
    t('TRAINER_COL_NAME_SPEC'),
    t('TRAINER_COL_ACTIVE_CLIENTS'),
    t('TRAINER_COL_SESSIONS'),
    t('TRAINER_COL_COMPLETION_RATE'),
    t('TRAINER_COL_RATING'),
    t('TRAINER_COL_REVENUE'),
    t('TRAINER_COL_RETENTION'),
  ];

  return (
    <div data-testid="manager_reports-trainers-table-region" className="w-full rounded-2xl border border-border bg-card shadow-card overflow-hidden" role="region" aria-label={t('TRAINER_TABLE_ARIA')}>
      <div tabIndex={0} className="max-h-96 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
        <ManagerInfrastructureResponsiveTable mobilePattern="horizontal-scroll" labels={headers}>
          <table className="w-full text-start border-collapse">
            <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
              <tr>
                {headers.map((h, idx) => (
                  <th
                    key={h}
                    className={`text-start text-xs font-semibold text-text-secondary uppercase tracking-wider px-5 py-3 whitespace-nowrap ${
                      idx === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : ''
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT}>
                    <ManagerReportsOverviewEmptyState />
                  </td>
                </tr>
              ) : (
                data.map((trainer) => (
                  <tr key={trainer.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                    <td className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover border-e border-border px-5 py-3.5 whitespace-nowrap motion-safe:transition-colors">
                      <div className="flex items-center gap-2">
                        <div>
                          <Link
                            href={`${MANAGER_REPORTS_OVERVIEW_ROUTES.LINKS.STAFF_DIRECTORY}?search=${encodeURIComponent(trainer.trainerName)}`}
                            className="text-sm font-semibold text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                            title={t('TRAINER_VIEW_IN_STAFF_DIR', { name: trainer.trainerName })}
                          >
                            {trainer.trainerName}
                          </Link>
                          <p className="text-xs text-text-secondary">{trainer.specialization}</p>
                        </div>
                        <CopyButton value={trainer.trainerName} />
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm font-medium text-text-primary whitespace-nowrap">
                      {t('TRAINER_CLIENTS_COUNT', { count: ManagerReportsOverviewFormatNumber(trainer.activeClients, locale) })}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-medium text-text-primary whitespace-nowrap">
                      {t('TRAINER_SESSIONS_COUNT', { count: ManagerReportsOverviewFormatNumber(trainer.sessionsCompleted, locale) })}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text">
                        <Award size={18} strokeWidth={2} aria-hidden="true" />
                        {ManagerReportsOverviewFormatPercent(trainer.completionRate, locale)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-warning-text">
                        <Star size={18} fill="currentColor" strokeWidth={2} aria-hidden="true" />
                        {ManagerReportsOverviewFormatDecimal(trainer.avgRating, locale)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-success-text whitespace-nowrap">
                      {formatReportCurrency(trainer.revenueGenerated)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-text">
                        <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />
                        {ManagerReportsOverviewFormatPercent(trainer.retentionRate, locale)}
                      </span>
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

