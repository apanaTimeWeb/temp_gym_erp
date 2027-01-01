"use client";
// RESPONSIBILITY: Renders the paginated Progress entries table/card stack with responsive search and dropdown filtering.
// DATA FLOW: Query response → filtered rows/cards; URL page/sort → query refresh; delete → typed confirmation → mutation.

import { useState, useMemo } from 'react';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import TrainerCoachingIndividualProgressQuickViewModal from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressQuickViewModal';
import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import TrainerInfrastructurePagination from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressTrainerInfrastructurePagination';
import TrainerProgressTrackingSortDirectionIcon from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressProgressTrackingSortDirectionIcon';
import { TRAINER_PROGRESS_TRACKING_PROGRESS_TABLE_COLUMNS } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressProgressTrackingConstants';
import { displayValue } from '@/lib/display_value';
import { sanitizeCsvCell } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressCsvSafety';
import { TrainerProgressTrackingFormatNumber, TrainerProgressTrackingFormatDate } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressProgressTrackingDisplayFormatters';
import type { TrainerProgressTrackingTableProps } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingTableProps';
import type { TrainerProgressTrackingProgressEntry, TrainerProgressTrackingProgressSortField } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingTypes';
import { TrainerCoachingIndividualProgressProgressTrackingFilterBar } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressProgressTrackingFilterBar';

export default function TrainerProgressTrackingTable({
  entries,
  totalEntries,
  currentPage,
  itemsPerPage,
  sortBy,
  sortDirection,
  onPageChange,
  onSort,
  onEdit,
  onDelete,
  onRefresh,
  isRefreshing,
}: TrainerProgressTrackingTableProps) {
  const locale = useLocale();
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');

  const [quickViewEntry, setQuickViewEntry] = useState<TrainerProgressTrackingProgressEntry | null>(null);
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | '30d' | '3m' | '6m' | 'this_year'>('all');
  const [bmiCategoryFilter, setBmiCategoryFilter] = useState<'all' | 'normal' | 'overweight' | 'underweight' | 'body_fat'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const handleDelete = (entry: TrainerProgressTrackingProgressEntry) => {
    onDelete(entry.id);
  };

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (dateRangeFilter !== 'all') {
        const entryDate = new Date(entry.date).getTime();
        const now = new Date().getTime();
        const dayMs = 24 * 60 * 60 * 1000;
        if (dateRangeFilter === '30d' && now - entryDate > 30 * dayMs) return false;
        if (dateRangeFilter === '3m' && now - entryDate > 90 * dayMs) return false;
        if (dateRangeFilter === '6m' && now - entryDate > 180 * dayMs) return false;
        if (dateRangeFilter === 'this_year') {
          if (new Date(entry.date).getFullYear() !== new Date().getFullYear()) return false;
        }
      }

      if (bmiCategoryFilter === 'normal' && (entry.bmi < 18.5 || entry.bmi > 24.9)) return false;
      if (bmiCategoryFilter === 'overweight' && entry.bmi < 25) return false;
      if (bmiCategoryFilter === 'underweight' && entry.bmi >= 18.5) return false;
      if (bmiCategoryFilter === 'body_fat' && entry.bodyFatPercent == null) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const notesMatch = entry.notes?.toLowerCase().includes(q);
        const dateMatch = entry.date.toLowerCase().includes(q);
        if (!notesMatch && !dateMatch) return false;
      }

      return true;
    });
  }, [entries, dateRangeFilter, bmiCategoryFilter, searchQuery]);

  const hasActiveFilters = dateRangeFilter !== 'all' || bmiCategoryFilter !== 'all' || searchQuery.trim() !== '';

  const handleExportCsv = () => {
    if (filteredEntries.length === 0) return;
    const header = ['ID', 'Date', 'Weight (kg)', 'BMI', 'Body Fat (%)', 'Muscle Mass (kg)', 'Notes'];
    const csvRows = [
      header.join(','),
      ...filteredEntries.map((entry) =>
        [
          sanitizeCsvCell(entry.id),
          sanitizeCsvCell(entry.date),
          entry.weightKg,
          entry.bmi,
          entry.bodyFatPercent ?? '',
          entry.muscleMassKg ?? '',
          sanitizeCsvCell(entry.notes),
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'member_progress_history.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.max(1, Math.ceil(totalEntries / itemsPerPage));
  const compactColumns = TRAINER_PROGRESS_TRACKING_PROGRESS_TABLE_COLUMNS.filter((col) =>
    col.field === 'date' ||
    col.field === 'weightKg' ||
    col.field === 'bmi' ||
    col.field === 'bodyFatPercent' ||
    col.field === 'muscleMassKg'
  );
  const TABLE_COLUMN_COUNT = compactColumns.length + 1;

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden space-y-0">
      <TrainerCoachingIndividualProgressProgressTrackingFilterBar
        dateRangeFilter={dateRangeFilter}
        setDateRangeFilter={setDateRangeFilter}
        bmiCategoryFilter={bmiCategoryFilter}
        setBmiCategoryFilter={setBmiCategoryFilter}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredCount={filteredEntries.length}
        totalEntries={totalEntries}
        onExportCsv={filteredEntries.length > 0 ? handleExportCsv : undefined}
        onRefresh={onRefresh}
        isRefreshing={isRefreshing}
      />

      {/* Desktop Table View */}
      <div className="hidden md:block">
        <div className="max-h-160 overflow-y-auto overflow-x-hidden">
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 z-10 bg-input border-b border-border shadow-card">
              <tr className="bg-input" data-testid="trainer_progress_tracking-TrainerProgressTrackingTable-row-1">
                {compactColumns.map((column: { labelKey: string; field: string | null }) => (
                  <th
                    key={column.labelKey}
                    scope="col"
                    className="px-3 py-3 text-start text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap"
                  >
                    {column.field ? (
                      <button
                        type="button"
                        onClick={() => onSort(column.field as TrainerProgressTrackingProgressSortField)}
                        className="min-w-11 min-h-11 inline-flex items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all"
                        aria-label={t('TEXT_SORT_COLUMN', { column: t(column.labelKey) })}
                        data-testid={`trainer_progress_tracking-progress-table-sort-${column.field ?? column.labelKey}`}
                      >
                        {t(column.labelKey)}
                        <TrainerProgressTrackingSortDirectionIcon active={sortBy === column.field} direction={sortDirection} />
                      </button>
                    ) : (
                      t(column.labelKey)
                    )}
                  </th>
                ))}
                <th scope="col" className="px-3 py-3 text-start text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">{t('TEXT_ACTIONS')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT} className="py-12 text-center text-text-secondary">
                    <p className="text-sm font-semibold text-text-primary">{t('TEXT_NO_PROGRESS_ENTRIES_YET')}</p>
                    {hasActiveFilters && (
                      <p className="text-xs text-text-secondary mt-1">{t('TEXT_IP_NO_FILTERED_ENTRIES')}</p>
                    )}
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => (
                  <tr key={entry.id} data-testid={`trainer_progress_tracking-progress-table-row-${entry.id}`} className="hover:bg-surface-hover motion-safe:transition-colors group">
                    <td className="px-3 py-3 text-text-primary whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-text-primary text-sm">
                          {TrainerProgressTrackingFormatDate(entry.date, locale)}
                        </span>
                        <CopyButton value={entry.date} label={t('TEXT_COPY_DATE')} />
                      </div>
                      <p className="text-xs text-text-secondary font-mono flex items-center gap-1.5 mt-0.5">#{entry.id.slice(-6)}</p>
                    </td>
                    <td className="px-3 py-3 text-text-primary whitespace-nowrap">{TrainerProgressTrackingFormatNumber(entry.weightKg, locale)} kg</td>
                    <td className="px-3 py-3 text-text-primary whitespace-nowrap">{TrainerProgressTrackingFormatNumber(entry.bmi, locale)}</td>
                    <td className="px-3 py-3 text-text-primary whitespace-nowrap">{entry.bodyFatPercent == null ? displayValue(entry.bodyFatPercent) : `${TrainerProgressTrackingFormatNumber(entry.bodyFatPercent, locale)}%`}</td>
                    <td className="px-3 py-3 text-text-primary whitespace-nowrap">{entry.muscleMassKg == null ? displayValue(entry.muscleMassKg) : `${TrainerProgressTrackingFormatNumber(entry.muscleMassKg, locale)} kg`}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setQuickViewEntry(entry); }}
                          className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl border border-border bg-info-bg text-info-text hover:bg-info hover:text-on-info motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                          aria-label={t('TEXT_IP_VIEW_ENTRY_DETAILS', { date: entry.date })}
                          title={t('TEXT_IP_VIEW_FULL_MEASUREMENTS')}
                          data-testid={`trainer_progress_tracking-progress-table-view-${entry.id}`}
                        >
                          <Eye size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); onEdit(entry); }}
                          className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl border border-border bg-warning-bg text-warning-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                          aria-label={t('TEXT_EDIT_ENTRY_65440F')}
                          title={t('TEXT_EDIT_ENTRY_65440F')}
                          data-testid={`trainer_progress_tracking-progress-table-edit-${entry.id}`}
                        >
                          <Pencil size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); void handleDelete(entry); }}
                          className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl border border-border bg-danger-bg text-danger-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                          aria-label={t('TEXT_DELETE_ENTRY')}
                          title={t('TEXT_DELETE_ENTRY')}
                          data-testid={`trainer_progress_tracking-progress-table-delete-${entry.id}`}
                        >
                          <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card Stack */}
      <div className="md:hidden space-y-3 p-3">
        {filteredEntries.map((entry) => (
          <article key={entry.id} className="bg-card rounded-xl border border-border p-4 shadow-card" data-testid={`trainer-progress-tracking-progress-table-card-${entry.id}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold text-text-primary truncate">{TrainerProgressTrackingFormatDate(entry.date, locale)}</h3>
                <p className="text-xs text-text-secondary">{t('TEXT_DATE')}</p>
              </div>
              <span className="shrink-0 inline-flex px-2 py-1 rounded-md text-xs font-semibold bg-info-bg text-info-text" data-testid={`trainer-progress-tracking-table-entry-state-${entry.id}`}>
                {t('TEXT_PROGRESS_TRACKING')}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_WEIGHT_KG')}</span><span className="text-text-primary">{TrainerProgressTrackingFormatNumber(entry.weightKg, locale)} kg</span></p>
              <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_BMI')}</span><span className="text-text-primary">{TrainerProgressTrackingFormatNumber(entry.bmi, locale)}</span></p>
              <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_BODY_FAT_PERCENT')}</span><span className="text-text-primary">{entry.bodyFatPercent == null ? displayValue(entry.bodyFatPercent) : `${TrainerProgressTrackingFormatNumber(entry.bodyFatPercent, locale)}%`}</span></p>
              <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_MUSCLE_MASS_KG')}</span><span className="text-text-primary">{entry.muscleMassKg == null ? displayValue(entry.muscleMassKg) : `${TrainerProgressTrackingFormatNumber(entry.muscleMassKg, locale)} kg`}</span></p>
            </div>
            <div className="mt-4 pt-3 border-t border-border flex gap-2">
              <button type="button" onClick={() => setQuickViewEntry(entry)} className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-info-bg text-info-text font-semibold px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"><Eye size={18} strokeWidth={2} aria-hidden="true" />{t('TEXT_IP_VIEW_DETAILS')}</button>
              <button type="button" onClick={() => onEdit(entry)} className="min-h-11 flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-warning-bg text-warning-text font-semibold hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer" aria-label={t('TEXT_EDIT_ENTRY_65440F')} data-testid="trainer_progress_tracking-trainerprogresstrackingtable-button_5">
                <Pencil size={18} strokeWidth={2} aria-hidden="true" />{t('TEXT_EDIT')}
              </button>
              <button type="button" onClick={() => void handleDelete(entry)} className="min-h-11 flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-danger-bg text-danger-text font-semibold hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer" aria-label={t('TEXT_DELETE_ENTRY')} data-testid="trainer_progress_tracking-trainerprogresstrackingtable-button_6">
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />{t('TEXT_DELETE')}
              </button>
            </div>
          </article>
        ))}
        {filteredEntries.length === 0 && <div className="text-center py-10 text-text-secondary">{t('TEXT_NO_PROGRESS_ENTRIES_YET')}</div>}
      </div>

      <TrainerInfrastructurePagination currentPage={currentPage} totalPages={totalPages} totalItems={totalEntries} itemsPerPage={itemsPerPage} onPageChange={onPageChange} />
      <TrainerCoachingIndividualProgressQuickViewModal entry={quickViewEntry} onClose={() => setQuickViewEntry(null)} onEdit={onEdit} />
    </div>
  );
}
