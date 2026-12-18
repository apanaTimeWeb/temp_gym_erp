// RESPONSIBILITY: Composes the trainer attendance screen from query-backed sections; attendance API logic stays in hooks.
"use client";
import { useTranslations } from 'next-intl';
import { Calendar as CalendarIcon, Download, List, Loader2, LogIn, LogOut, RefreshCw } from 'lucide-react';
import { useTrainerAttendanceMain } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/hooks/useTrainerOperationsTrainerAttendanceAttendanceMain';
import TrainerAttendanceKPIs from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceAttendanceKPIs';
import TrainerAttendanceMyAttendanceView from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceAttendanceMyAttendanceView';
import TrainerAttendanceMyAttendanceSummaryView from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceAttendanceMyAttendanceSummaryView';
import TrainerOperationsTrainerAttendanceDateFilterDropdown from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceDateFilterDropdown';

 export default function TrainerOperationsTrainerAttendanceMain() {
  const model = useTrainerAttendanceMain();
  const t = useTranslations('TRAINER_ATTENDANCE');

  const handleExportCsv = () => {
    const header = ['Record ID', 'Type', 'Name', 'Date', 'Check-In', 'Check-Out', 'Duration (mins)', 'Method'];
    const rows = [
      header.join(','),
      ...model.records.map((r) =>
        [
          r.id,
          r.type,
          `"${String(r.staff?.name ?? r.member?.name ?? '').replace(/"/g, '""')}"`,
          r.date,
          r.checkIn ?? '',
          r.checkOut ?? '',
          r.durationMinutes ?? '',
          `"${String(r.checkInMethod ?? '').replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trainer_attendance_report.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
   <main className="min-h-full space-y-5 p-4 sm:p-6">
    {/* Header + Primary Self Check-In/Out + Date Range */}
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
     <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-info to-transparent" />
     <div>
       <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_MY_ATTENDANCE_TAB')}</h1>
       <p className="text-sm text-secondary mt-1">{t('TEXT_TRAINER_MONTHLY_BIOMETRIC_ATTENDANCE_LOG_B8F726BF')}</p>
     </div>
     <div className="flex flex-wrap items-center gap-2.5">
       <TrainerOperationsTrainerAttendanceDateFilterDropdown />
       <button
         type="button"
         onClick={() => void model.handleSelfCheckIn()}
         disabled={model.selfCheckInPending}
         className="h-11 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-success hover:brightness-105 px-4 text-sm text-on-success font-semibold shadow-sm disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
       >
         {model.selfCheckInPending ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <LogIn size={16} aria-hidden="true" />}
         <span>{t('TEXT_CHECK_IN')}</span>
       </button>
       <button
         type="button"
         onClick={() => void model.handleSelfCheckOut()}
         disabled={model.selfCheckOutPending}
         className="h-11 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 text-sm text-on-primary font-semibold shadow-sm disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
       >
         {model.selfCheckOutPending ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <LogOut size={16} aria-hidden="true" />}
         <span>{t('TEXT_CHECK_OUT')}</span>
       </button>
     </div>
    </div>

    <TrainerAttendanceKPIs stats={model.stats} isPending={model.statsQuery.isPending} isError={model.statsQuery.isError} onRetry={() => void model.statsQuery.refetch()} />
    <TrainerAttendanceMyAttendanceSummaryView model={model} />

    {/* View Switcher + Refresh / Export Toolbar Card (cleanly separated from Calendar/Table below) */}
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1.5 rounded-xl border border-border bg-input p-1">
        <button
          type="button"
          onClick={() => model.setViewMode('calendar')}
          aria-pressed={model.viewMode === 'calendar'}
          className={`min-h-11 inline-flex items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${model.viewMode === 'calendar' ? 'bg-primary text-on-primary shadow-sm' : 'text-secondary hover:text-text-primary'}`}
        >
          <CalendarIcon size={16} aria-hidden="true" />
          <span>{t('TEXT_CALENDAR')}</span>
        </button>
        <button
          type="button"
          onClick={() => model.setViewMode('table')}
          aria-pressed={model.viewMode === 'table'}
          className={`min-h-11 inline-flex items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${model.viewMode === 'table' ? 'bg-primary text-on-primary shadow-sm' : 'text-secondary hover:text-text-primary'}`}
        >
          <List size={16} aria-hidden="true" />
          <span>{t('TEXT_LIST')}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void model.handleRefresh()}
          disabled={model.isRefreshing}
          className="h-11 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-info/30 bg-info-bg hover:brightness-105 px-4 text-sm text-info font-semibold disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
        >
          <RefreshCw size={16} className={model.isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
          <span>{t('TEXT_REFRESH_ATTENDANCE_RECORDS')}</span>
        </button>
        <button
          type="button"
          onClick={handleExportCsv}
          className="h-11 min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-info/30 bg-info-bg hover:brightness-105 px-4 text-sm text-info font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
          data-testid="trainer_attendance-export-csv-button"
        >
          <Download size={16} aria-hidden="true" />
          <span>{t('TEXT_TA_EXPORT_LOG')}</span>
        </button>
      </div>
    </div>

    <TrainerAttendanceMyAttendanceView model={model} />
   </main>
  );
}
