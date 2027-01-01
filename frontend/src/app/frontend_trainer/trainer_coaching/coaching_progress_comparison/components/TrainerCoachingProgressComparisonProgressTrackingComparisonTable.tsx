"use client";
// RESPONSIBILITY: Renders the read-only member progress comparison as a semantic desktop table and mobile card stack.
// DATA FLOW: Progress comparison query → snapshot rows → trend/metric presentation.
import { useMemo, useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, Download, Eye, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';
import TrainerCoachingProgressComparisonQuickViewModal from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonQuickViewModal';
import TrainerProgressTrackingComparisonEmptyState from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonProgressTrackingComparisonEmptyState';
import TrainerInfrastructureTooltip from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonTrainerInfrastructureTooltip';
import TrainerProgressTrackingComparisonDelta from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonProgressTrackingComparisonDelta';
import { sanitizeCsvCell } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonCsvSafety';
import { TrainerProgressTrackingFormatNumber } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonProgressTrackingDisplayFormatters';
import type { TrainerProgressTrackingComparisonTableProps } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingComparisonTableProps';
import type { TrainerProgressTrackingComparisonMemberSnapshot } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingTypes';

const TREND_CONFIG = {
  improving: { labelKey: 'TEXT_IMPROVING', icon: TrendingUp, cls: 'bg-success-bg text-success-text border-border' },
  plateau: { labelKey: 'TEXT_PLATEAU', icon: Minus, cls: 'bg-warning-bg text-warning-text border-border' },
  declining: { labelKey: 'TEXT_DECLINING', icon: TrendingDown, cls: 'bg-danger-bg text-danger-text border-border' },
  insufficient: { labelKey: 'TEXT_INSUFFICIENT', icon: AlertCircle, cls: 'bg-input text-text-secondary border-border' },
} as const;

type SortField = 'memberName' | 'latestWeightKg' | 'weightChangeKg' | 'muscleMassChange';

/**
 * @description Renders side-by-side progress comparison with complete measurement visibility on desktop and mobile.
 * @dependencies Progress comparison snapshots, localized labels, formula-safe CSV helper, and delta presentation.
 * @edge-case Empty comparison renders the documented empty state; nullable metrics use en-dash fallbacks via displayValue().
 */
export default function TrainerProgressTrackingComparisonTable({ snapshots }: TrainerProgressTrackingComparisonTableProps) {
  const locale = useLocale();
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');
  const [quickViewSnapshot, setQuickViewSnapshot] = useState<TrainerProgressTrackingComparisonMemberSnapshot | null>(null);
  const [sortField, setSortField] = useState<SortField>('memberName');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const sortedSnapshots = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...snapshots].sort((a, b) => {
      if (sortField === 'memberName') return a.memberName.localeCompare(b.memberName) * dir;
      const va = a[sortField] ?? Number.NEGATIVE_INFINITY;
      const vb = b[sortField] ?? Number.NEGATIVE_INFINITY;
      return (va - vb) * dir;
    });
  }, [snapshots, sortField, sortDir]);

  if (snapshots.length === 0) return <TrainerProgressTrackingComparisonEmptyState />;

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const handleExportCsv = () => {
    const header = ['Member ID', 'Member Name', 'Trend', 'Latest Weight (kg)', 'Weight Delta (kg)', 'Muscle Delta (kg)', 'Latest BMI', 'Body Fat (%)', 'Entries'];
    const csvRows = [
      header.map((col) => sanitizeCsvCell(col)).join(','),
      ...sortedSnapshots.map((s) =>
        [
          sanitizeCsvCell(s.memberId),
          sanitizeCsvCell(s.memberName),
          sanitizeCsvCell(s.trend),
          sanitizeCsvCell(s.latestWeightKg ?? ''),
          sanitizeCsvCell(s.weightChangeKg ?? ''),
          sanitizeCsvCell(s.muscleMassChange ?? ''),
          sanitizeCsvCell(s.latestBmi ?? ''),
          sanitizeCsvCell(s.latestBodyFatPercent ?? ''),
          sanitizeCsvCell(s.totalEntries),
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'member_progress_comparison.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const sortColumns: Array<{ key: string; field: SortField | null }> = [
    { key: 'TEXT_MEMBER', field: 'memberName' },
    { key: 'TEXT_TREND', field: null },
    { key: 'TEXT_WEIGHT_KG', field: 'latestWeightKg' },
    { key: 'TEXT_DELTA_WEIGHT', field: 'weightChangeKg' },
    { key: 'TEXT_DELTA_MUSCLE', field: 'muscleMassChange' },
    { key: 'TEXT_ACTIONS', field: null },
  ];

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border bg-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{t('TEXT_MEMBER_COMPARISON_LATEST_SNAPSHOT')}</h3>
          <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_CHANGE_FROM_FIRST_TO_LATEST_ENTRY')}</p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          data-testid="trainer_comparison-export-csv"
          className="h-11 min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-success-bg px-4 text-sm font-semibold text-success-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <Download size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('TEXT_PC_EXPORT_CSV')}</span>
        </button>
      </div>
      <div className="hidden md:block">
        <div className="max-h-160 overflow-y-auto overflow-x-hidden">
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 z-10 bg-input border-b border-border shadow-card">
              <tr className="bg-input" data-testid="trainer_progress_tracking-TrainerProgressTrackingComparisonTable-row-1">
                {sortColumns.map(({ key, field }) => (
                  <th
                    key={key}
                    scope="col"
                    className="px-3 py-3 text-start text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap"
                  >
                    {field ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(field)}
                        className="min-h-11 inline-flex items-center gap-1 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded cursor-pointer"
                      >
                        <span>{t(key)}</span>
                        {sortField === field ? (
                          sortDir === 'asc' ? <ArrowUp size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" /> : <ArrowDown size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
                        ) : (
                          <ArrowUpDown size={18} strokeWidth={2} className="opacity-50" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      t(key)
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedSnapshots.map((snapshot) => {
                const trend = TREND_CONFIG[snapshot.trend];
                const TrendIcon = trend.icon;
                return (
                  <tr
                    key={snapshot.memberId}
                    className="hover:bg-surface-hover motion-safe:transition-colors group"
                    data-testid="trainer_progress_tracking-TrainerProgressTrackingComparisonTable-row-2"
                  >
                    <td className="px-3 py-3 font-medium text-text-primary">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-primary-subtle flex items-center justify-center text-primary-text text-xs font-bold shrink-0" aria-hidden="true">
                          {snapshot.memberName.charAt(0)}
                        </div>
                        <span className="font-bold text-text-primary text-sm truncate">{snapshot.memberName}</span>
                        <CopyButton value={snapshot.memberName} label={t('TEXT_COPY_MEMBER_NAME')} />
                      </div>
                      <p className="text-xs text-text-secondary font-mono flex items-center gap-1.5 mt-0.5 ms-9">#{snapshot.memberId.slice(-6)}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${trend.cls}`}>
                        <TrendIcon size={18} strokeWidth={2} aria-hidden="true" />{t(trend.labelKey)}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-text-primary whitespace-nowrap">{snapshot.latestWeightKg == null ? displayValue(snapshot.latestWeightKg) : `${TrainerProgressTrackingFormatNumber(snapshot.latestWeightKg, locale)} kg`}</td>
                    <td className="px-3 py-3 whitespace-nowrap"><TrainerProgressTrackingComparisonDelta value={snapshot.weightChangeKg} lowerIsBetter={true} /></td>
                    <td className="px-3 py-3 whitespace-nowrap"><TrainerProgressTrackingComparisonDelta value={snapshot.muscleMassChange} lowerIsBetter={false} /></td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setQuickViewSnapshot(snapshot)}
                        className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl border border-border bg-info-bg text-info-text hover:bg-info hover:text-on-info motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                        aria-label={t('TEXT_PC_VIEW_COMPARISON_ARIA', { name: snapshot.memberName })}
                        title={t('TEXT_PC_VIEW_COMPARISON_TITLE')}
                        data-testid={`trainer_comparison-view-${snapshot.memberId}`}
                      >
                        <Eye size={18} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="md:hidden space-y-3 p-3">
        {sortedSnapshots.map((snapshot) => {
          const trend = TREND_CONFIG[snapshot.trend];
          const TrendIcon = trend.icon;
          return (
            <article key={snapshot.memberId} className="bg-card rounded-xl border border-border p-4 shadow-card" data-testid={`trainer-progress-tracking-comparison-table-card-${snapshot.memberId}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-primary-subtle flex items-center justify-center text-primary-text text-xs font-bold shrink-0" aria-hidden="true">{snapshot.memberName.charAt(0)}</div>
                  <TrainerInfrastructureTooltip content={snapshot.memberName}><h4 className="font-semibold text-text-primary truncate">{snapshot.memberName}</h4></TrainerInfrastructureTooltip>
                </div>
                <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold border ${trend.cls}`}><TrendIcon size={18} strokeWidth={2} aria-hidden="true" />{t(trend.labelKey)}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_WEIGHT_KG')}</span><span className="text-text-primary">{snapshot.latestWeightKg == null ? displayValue(snapshot.latestWeightKg) : TrainerProgressTrackingFormatNumber(snapshot.latestWeightKg, locale)}</span></p>
                <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_BMI')}</span><span className="text-text-primary">{snapshot.latestBmi == null ? displayValue(snapshot.latestBmi) : TrainerProgressTrackingFormatNumber(snapshot.latestBmi, locale)}</span></p>
                <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_BODY_FAT_PERCENT')}</span><span className="text-text-primary">{snapshot.latestBodyFatPercent == null ? displayValue(null) : `${TrainerProgressTrackingFormatNumber(snapshot.latestBodyFatPercent, locale)}%`}</span></p>
                <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_MUSCLE_MASS_KG')}</span><span className="text-text-primary">{snapshot.latestMuscleMassKg == null ? displayValue(snapshot.latestMuscleMassKg) : TrainerProgressTrackingFormatNumber(snapshot.latestMuscleMassKg, locale)}</span></p>
                <div><span className="block text-xs font-semibold text-text-secondary uppercase mb-1">{t('TEXT_DELTA_WEIGHT')}</span><TrainerProgressTrackingComparisonDelta value={snapshot.weightChangeKg} lowerIsBetter={true} /></div>
                <div><span className="block text-xs font-semibold text-text-secondary uppercase mb-1">{t('TEXT_DELTA_MUSCLE')}</span><TrainerProgressTrackingComparisonDelta value={snapshot.muscleMassChange} lowerIsBetter={false} /></div>
                <p className="col-span-2"><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_ENTRIES')}</span><span className="text-text-primary">{TrainerProgressTrackingFormatNumber(snapshot.totalEntries, locale)}</span></p>
              </div>
              <div className="mt-4 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setQuickViewSnapshot(snapshot)}
                  className="w-full min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-info-bg text-info-text text-xs font-semibold hover:bg-info hover:text-on-info motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                >
                  <Eye size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_PC_VIEW_COMPARISON')}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="border-t border-border px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between bg-card text-xs text-text-secondary">
        <p>{t('TEXT_PC_SHOWING_RECORDS', { count: TrainerProgressTrackingFormatNumber(snapshots.length, locale) })}</p>
      </div>
      <TrainerCoachingProgressComparisonQuickViewModal
        snapshot={quickViewSnapshot}
        onClose={() => setQuickViewSnapshot(null)}
      />
    </div>
  );
}
