"use client";
// RESPONSIBILITY: Renders the Trainer Sessions workspace by composing filters, session records, and child modal surfaces; orchestration lives in hooks.
// DATA FLOW: page.tsx -> useTrainerSessionsMain + useTrainerCoachingSessionsBookingRequests -> Session views/modals.
import { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import TrainerSessionsAttendanceModal from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsAttendanceModal';
import { TrainerCoachingSessionsBookingRequests, type ClientBookingRequest } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsBookingRequests';
import TrainerSessionsEditModal from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsEditModal';
import {
  TrainerCoachingSessionsFilterToolbar,
  type TrainerSessionsSortDirection,
  type TrainerSessionsSortField,
} from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsFilterToolbar';
import TrainerSessionsKPIs from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsKPIs';
import { TrainerCoachingSessionsListSection } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsListSection';
import TrainerCoachingSessionsLiveWorkoutModal from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsLiveWorkoutModal';
import TrainerSessionsLoadingSkeleton from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsLoadingSkeleton';
import TrainerCoachingSessionsLocalProviders from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsLocalProviders';
import TrainerSessionsScheduleModal from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsScheduleModal';
import TrainerCoachingSessionsSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsSectionErrorBoundary';
import { TRAINER_SESSIONS_SESSION_TYPE } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/TrainerCoachingSessionsConstants';
import { useTrainerCoachingSessionsBookingRequests } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/hooks/useTrainerCoachingSessionsBookingRequests';
import { useTrainerSessionsMain } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/hooks/useTrainerCoachingSessionsMain';
import { sanitizeCsvCell } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/utils/TrainerCoachingSessionsCsvSafety';
import type { TrainerSessionsTrainerSession } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsTypes';

function parseSessionTimeMinutes(value?: string): number {
  if (!value) return Number.MAX_SAFE_INTEGER;
  const trimmed = value.trim();
  const match12 = /^(\d{1,2}):(\d{2})\s?(AM|PM)$/i.exec(trimmed);
  if (match12) {
    let h = Number(match12[1]);
    const m = Number(match12[2]);
    const periodRaw = match12[3];
    if (!periodRaw) return Number.MAX_SAFE_INTEGER;
    const period = periodRaw.toUpperCase();
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }
  const match24 = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (match24) return Number(match24[1]) * 60 + Number(match24[2]);
  return Number.MAX_SAFE_INTEGER;
}

function TrainerSessionsMainContent() {
  const t = useTranslations('TRAINER_SESSIONS');
  const viewModel = useTrainerSessionsMain();
  const { bookingRequests, acceptBooking, declineBooking } = useTrainerCoachingSessionsBookingRequests();

  const {
    filter, setFilter, date, setDate, sessions, memberOptions,
    memberOptionsIsPending, memberOptionsIsError, memberOptionsIsFetching, retryMemberOptions,
    isPending, isError, refetch,
    showScheduleModal, setShowScheduleModal, attendanceSession, setAttendanceSession, editingSession, setEditingSession,
    handleAttendanceSubmit, handleNoShowSession, handleCancelSession, handleScheduleSubmit, handleEditSuccess, createSessionPending,
    markNoShowSessionPending, cancelSessionPending, isFetching,
  } = viewModel;

  const [statusDropdown, setStatusDropdown] = useState('ALL');
  const [sessionType, setSessionType] = useState('ALL');
  const [memberFilter, setMemberFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<TrainerSessionsSortField>('time');
  const [sortDirection, setSortDirection] = useState<TrainerSessionsSortDirection>('asc');
  const [sessionsPage, setSessionsPage] = useState(1);
  const [acceptedBooking, setAcceptedBooking] = useState<ClientBookingRequest | null>(null);
  const [liveWorkoutSession, setLiveWorkoutSession] = useState<TrainerSessionsTrainerSession | null>(null);
  const sessionsPerPage = 10;

  const filteredSessions = useMemo(() => {
    const filtered = sessions.filter((s) => {
      if (statusDropdown !== 'ALL' && s.status !== statusDropdown) return false;
      if (sessionType !== 'ALL' && s.type !== sessionType) return false;
      if (memberFilter !== 'ALL') {
        const matchesMember =
          s.member === memberFilter ||
          s.enrolledMembers?.some((m) => m.id === memberFilter || m.name === memberFilter);
        if (!matchesMember) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matches =
          s.title?.toLowerCase().includes(q) ||
          s.member?.toLowerCase().includes(q) ||
          s.sessionNotes?.toLowerCase().includes(q) ||
          s.trainerNotes?.toLowerCase().includes(q) ||
          s.location?.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
    const factor = sortDirection === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title) * factor;
      if (sortBy === 'status') return a.status.localeCompare(b.status) * factor;
      return (parseSessionTimeMinutes(a.time) - parseSessionTimeMinutes(b.time)) * factor;
    });
  }, [sessions, statusDropdown, sessionType, memberFilter, searchQuery, sortBy, sortDirection]);

  const totalSessionsPages = Math.max(1, Math.ceil(filteredSessions.length / sessionsPerPage));
  const safeSessionsPage = Math.min(sessionsPage, totalSessionsPages);
  const paginatedSessions = filteredSessions.slice((safeSessionsPage - 1) * sessionsPerPage, safeSessionsPage * sessionsPerPage);
  const hasActiveFilters =
    filter !== 'All' || statusDropdown !== 'ALL' || sessionType !== 'ALL' || memberFilter !== 'ALL' || searchQuery.trim() !== '';

  const handleClearFilters = () => {
    setFilter('All');
    setStatusDropdown('ALL');
    setSessionType('ALL');
    setMemberFilter('ALL');
    setSearchQuery('');
    setSortBy('time');
    setSortDirection('asc');
    setSessionsPage(1);
  };

  const handleAcceptBooking = (id: string) => {
    const booking = bookingRequests.find((b) => b.id === id);
    if (booking) {
      setAcceptedBooking(booking);
      setShowScheduleModal(true);
    }
  };

  const handleLiveWorkoutComplete = async () => {
    if (liveWorkoutSession) setAttendanceSession(liveWorkoutSession);
    setLiveWorkoutSession(null);
  };

  const handleExportCsv = () => {
    const header = ['ID', 'Title', 'Type', 'Time', 'Duration', 'Member / Attendees', 'Status'];
    const csvRows = [
      header.map((col) => sanitizeCsvCell(col)).join(','),
      ...filteredSessions.map((s) =>
        [
          sanitizeCsvCell(s.id),
          sanitizeCsvCell(s.title),
          sanitizeCsvCell(s.type),
          sanitizeCsvCell(s.time),
          sanitizeCsvCell(s.duration),
          sanitizeCsvCell(s.type === TRAINER_SESSIONS_SESSION_TYPE.PT ? (s.member ?? '') : `${s.attendees}/${s.maxAttendees}`),
          sanitizeCsvCell(s.status),
        ].join(','),
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trainer_sessions_schedule.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-full pb-10 bg-page text-text-primary">
      <div className="p-4 sm:p-6 space-y-5 max-w-full min-w-0">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-info" />
          <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_CS_PAGE_HEADING')}</h1>
          <p className="text-sm text-text-secondary mt-1">{t('TEXT_CS_PAGE_SUBTITLE')}</p>
        </div>
        <TrainerCoachingSessionsSectionErrorBoundary sectionName="kpis" title={t('TEXT_CS_SECTION_ERROR_TITLE')} description={t('TEXT_CS_SECTION_ERROR_DESCRIPTION')} retryLabel={t('TEXT_RETRY')}>
          <TrainerSessionsKPIs />
        </TrainerCoachingSessionsSectionErrorBoundary>

        <div className="space-y-4 min-w-0">
          <TrainerCoachingSessionsSectionErrorBoundary sectionName="booking-requests" title={t('TEXT_CS_SECTION_ERROR_TITLE')} description={t('TEXT_CS_SECTION_ERROR_DESCRIPTION')} retryLabel={t('TEXT_RETRY')}>
            <TrainerCoachingSessionsBookingRequests
              bookingRequests={bookingRequests}
              onAccept={handleAcceptBooking}
              onDecline={(id) => { void declineBooking(id); }}
            />
          </TrainerCoachingSessionsSectionErrorBoundary>
          <TrainerCoachingSessionsFilterToolbar
            filter={filter} setFilter={(val) => { setFilter(val); setSessionsPage(1); }}
            date={date} setDate={(val) => { setDate(val); setSessionsPage(1); }}
            statusDropdown={statusDropdown} setStatusDropdown={(val) => { setStatusDropdown(val); setSessionsPage(1); }}
            sessionType={sessionType} setSessionType={(val) => { setSessionType(val); setSessionsPage(1); }}
            memberFilter={memberFilter} setMemberFilter={(val) => { setMemberFilter(val); setSessionsPage(1); }}
            searchQuery={searchQuery} setSearchQuery={(val) => { setSearchQuery(val); setSessionsPage(1); }}
            sortBy={sortBy} setSortBy={(val) => { setSortBy(val); setSessionsPage(1); }}
            sortDirection={sortDirection} onToggleSortDirection={() => { setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc')); setSessionsPage(1); }}
            memberOptions={memberOptions}
            onScheduleClick={() => { setAcceptedBooking(null); setShowScheduleModal(true); }}
            onClearFilters={handleClearFilters} hasActiveFilters={hasActiveFilters}
            onExportCsv={handleExportCsv} onRefresh={() => void refetch()} isRefreshing={isFetching}
          />
          {isPending ? <TrainerSessionsLoadingSkeleton /> : isError ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 bg-card rounded-xl border border-border">
              <p role="alert" className="text-danger-text" data-testid="trainer_sessions-main-error_state_51_1">{t('TEXT_UNABLE_TO_LOAD_SESSIONS_RIGHT_NOW_PLEASE_RETRY')}</p>
              <button type="button" onClick={() => void refetch()} disabled={isFetching} className="min-h-11 min-w-24 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-border text-primary-text hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid="trainer_sessions-trainersessionsmain-button_4">
                {isFetching ? <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />{t('TEXT_RETRYING')}</> : t('TEXT_RETRY')}
              </button>
            </div>
          ) : (
            <TrainerCoachingSessionsSectionErrorBoundary sectionName="list" title={t('TEXT_CS_SECTION_ERROR_TITLE')} description={t('TEXT_CS_SECTION_ERROR_DESCRIPTION')} retryLabel={t('TEXT_RETRY')}>
              <TrainerCoachingSessionsListSection
                paginatedSessions={paginatedSessions}
                totalFilteredCount={filteredSessions.length}
                sessionsPerPage={sessionsPerPage}
                safeSessionsPage={safeSessionsPage}
                totalSessionsPages={totalSessionsPages}
                onPageChange={setSessionsPage}
                onSchedule={() => { setAcceptedBooking(null); setShowScheduleModal(true); }}
                onStartLiveWorkout={setLiveWorkoutSession}
                onEditSession={setEditingSession}
                onNoShowSession={(id) => { void handleNoShowSession(id); }}
                onCancelSession={(id) => { void handleCancelSession(id); }}
                onAttendanceSession={setAttendanceSession}
                markNoShowSessionPending={markNoShowSessionPending}
                cancelSessionPending={cancelSessionPending}
              />
            </TrainerCoachingSessionsSectionErrorBoundary>
          )}
        </div>
      </div>

      {showScheduleModal && (
        <TrainerSessionsScheduleModal
          onClose={() => { setShowScheduleModal(false); setAcceptedBooking(null); }}
          onSubmit={async (dto) => {
            const ok = await handleScheduleSubmit(dto);
            if (ok && acceptedBooking) {
              await acceptBooking(acceptedBooking.id);
              setAcceptedBooking(null);
            }
            return ok;
          }}
          memberOptions={memberOptions} memberOptionsIsPending={memberOptionsIsPending}
          memberOptionsIsError={memberOptionsIsError} memberOptionsIsFetching={memberOptionsIsFetching}
          onRetryMemberOptions={retryMemberOptions} isSubmitting={createSessionPending} defaultDate={date}
          prefillClientName={acceptedBooking?.clientName} prefillTime={acceptedBooking?.preferredTime}
          prefillType={acceptedBooking?.sessionType} testId="trainer-sessions-main-schedule-modal"
        />
      )}
      {attendanceSession && <TrainerSessionsAttendanceModal session={attendanceSession} onClose={() => setAttendanceSession(null)} onSubmit={handleAttendanceSubmit} testId="trainer-sessions-main-attendance-modal" />}
      {editingSession && <TrainerSessionsEditModal session={editingSession} onClose={() => setEditingSession(null)} onSuccess={(_updatedSession, message) => handleEditSuccess(message)} />}
      {liveWorkoutSession && <TrainerCoachingSessionsLiveWorkoutModal session={liveWorkoutSession} onClose={() => setLiveWorkoutSession(null)} onComplete={handleLiveWorkoutComplete} />}
    </div>
  );
}

export default function TrainerSessionsMain() {
  return (
    <TrainerCoachingSessionsLocalProviders>
      <TrainerSessionsMainContent />
    </TrainerCoachingSessionsLocalProviders>
  );
}
