'use client';
// RESPONSIBILITY: Canonical Members attendance route with no self-attendance workflow UI.
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import TrainerOperationsMemberAttendanceLocalProviders from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceLocalProviders';
import TrainerAttendanceKPIs from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceAttendanceKPIs';
import TrainerAttendanceMembersView from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceAttendanceMembersView';
import TrainerAttendanceModal from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceAttendanceModal';
import TrainerOperationsMemberAttendanceQuickMark from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceQuickMark';
import TrainerOperationsMemberAttendanceMembersToolbar from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceMembersToolbar';
import { useTrainerAttendanceMain } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/useTrainerOperationsMemberAttendanceAttendanceMain';

export default function TrainerOperationsMemberAttendanceMembersMain() {
  const t = useTranslations('TRAINER_ATTENDANCE');
  const model = useTrainerAttendanceMain({ forcedTab: 'MEMBERS' });
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_GYM' | 'CHECKED_OUT'>('ALL');
  const [showQuickMark, setShowQuickMark] = useState(false);
  const { tab, setTab } = model.filters;
  useEffect(() => { if (tab !== 'MEMBERS') setTab('MEMBERS'); }, [tab, setTab]);

  const handleExportCsv = () => {
    const header = ['ID', 'Member', 'Date', 'Check In', 'Check Out', 'Duration (min)', 'Method'];
    const csvRows = [
      header.join(','),
      ...model.records.map((r) =>
        [
          r.id,
          `"${String(r.member?.name ?? r.staff?.name ?? '').replace(/"/g, '""')}"`,
          r.date,
          r.checkIn ?? '',
          r.checkOut ?? '',
          r.durationMinutes ?? '',
          r.checkInMethod ?? '',
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'member_attendance_records.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <TrainerOperationsMemberAttendanceLocalProviders>
      <main data-testid="trainer-canonical-operations_member_attendance" className="min-h-full space-y-5 bg-page p-4 text-text-primary sm:p-6">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-success via-info to-transparent" />
          <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_MEMBERS_TAB')}</h1>
          <p className="text-sm text-secondary mt-1">{t('TEXT_MA_MEMBERS_SUBTITLE')}</p>
        </div>
        <TrainerAttendanceKPIs stats={model.stats} isPending={model.statsQuery.isPending}
          isError={model.statsQuery.isError} onRetry={() => void model.statsQuery.refetch()} />
        {showQuickMark && (
          <TrainerOperationsMemberAttendanceQuickMark
            members={model.members}
            records={model.records}
            onQuickMark={model.handleQuickMark}
            onCheckOut={model.handleCheckOutRecord}
            onOpenModalWithMember={model.openModalForMember}
            onOpenModal={model.openModal}
            isPending={model.markAttendancePending}
          />
        )}
        <div className="space-y-4">
          <TrainerOperationsMemberAttendanceMembersToolbar
            model={model}
            onExportCsv={handleExportCsv}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            showQuickMark={showQuickMark}
            onToggleQuickMark={() => setShowQuickMark((prev) => !prev)}
          />
          <TrainerAttendanceMembersView model={model} statusFilter={statusFilter} />
        </div>
        <TrainerAttendanceModal isOpen={model.showModal} onClose={model.closeModal}
          initialMemberId={model.selectedMemberId}
          members={model.members} membersLoading={model.membersQuery.isPending || model.membersQuery.isFetching}
          membersError={model.membersQuery.isError} onRetryMembers={() => void model.membersQuery.refetch()}
          saving={model.markAttendancePending} onSubmit={model.handleMarkAttendance}
          testId="trainer-member-attendance-modal" />
      </main>
    </TrainerOperationsMemberAttendanceLocalProviders>
  );
}
