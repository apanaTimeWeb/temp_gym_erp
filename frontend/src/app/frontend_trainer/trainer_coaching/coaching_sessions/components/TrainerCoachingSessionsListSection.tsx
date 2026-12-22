"use client";
// RESPONSIBILITY: Renders paginated training session cards, status/type badges, actions, and pagination bar.
// DATA FLOW: TrainerSessionsMain -> paginatedSessions -> row actions -> parent callbacks.
import { CheckCircle, ChevronLeft, ChevronRight, Clock, Dumbbell, Loader2, MapPin, Pencil, User, Users, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import TrainerSessionsEmptyState from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsEmptyState';
import {
  TRAINER_SESSIONS_SESSION_STATUS,
  TRAINER_SESSIONS_SESSION_STATUS_STYLES,
  TRAINER_SESSIONS_SESSION_TYPE,
  TRAINER_SESSIONS_SESSION_TYPE_STYLES,
} from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/TrainerCoachingSessionsConstants';
import type { TrainerSessionsTrainerSession } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsTypes';

interface TrainerCoachingSessionsListSectionProps {
  paginatedSessions: TrainerSessionsTrainerSession[];
  totalFilteredCount: number;
  sessionsPerPage: number;
  safeSessionsPage: number;
  totalSessionsPages: number;
  onPageChange: (nextPage: number) => void;
  onSchedule: () => void;
  onStartLiveWorkout: (session: TrainerSessionsTrainerSession) => void;
  onEditSession: (session: TrainerSessionsTrainerSession) => void;
  onNoShowSession: (sessionId: string) => void;
  onCancelSession: (sessionId: string) => void;
  onAttendanceSession: (session: TrainerSessionsTrainerSession) => void;
  markNoShowSessionPending: boolean;
  cancelSessionPending: boolean;
}

export function TrainerCoachingSessionsListSection({
  paginatedSessions,
  totalFilteredCount,
  sessionsPerPage,
  safeSessionsPage,
  totalSessionsPages,
  onPageChange,
  onSchedule,
  onStartLiveWorkout,
  onEditSession,
  onNoShowSession,
  onCancelSession,
  onAttendanceSession,
  markNoShowSessionPending,
  cancelSessionPending,
}: TrainerCoachingSessionsListSectionProps) {
  const t = useTranslations('TRAINER_SESSIONS');

  return (
    <div className="grid gap-4 min-w-0">
      {paginatedSessions.map((session) => (
        <div key={session.id} className="bg-card rounded-xl shadow-card border border-border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 min-w-0 motion-safe:hover:-translate-y-0.5 motion-safe:transition-transform">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0 flex-1">
            <div className={`p-3 rounded-xl mt-0.5 shrink-0 ${TRAINER_SESSIONS_SESSION_TYPE_STYLES[session.type]}`}>
              {session.type === TRAINER_SESSIONS_SESSION_TYPE.PT ? <User size={18} strokeWidth={2} aria-hidden="true" /> : <Users size={18} strokeWidth={2} aria-hidden="true" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h3 className="font-bold text-text-primary text-base sm:text-lg truncate">{session.title}</h3>
                <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${TRAINER_SESSIONS_SESSION_TYPE_STYLES[session.type]}`}>
                  {t(session.type === TRAINER_SESSIONS_SESSION_TYPE.PT ? 'TEXT_PT' : 'TEXT_GROUP')}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-text-secondary">
                <span className="inline-flex items-center gap-1.5"><Clock size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />{session.time} ({session.duration})</span>
                <span aria-hidden="true">•</span>
                {session.type === TRAINER_SESSIONS_SESSION_TYPE.PT
                  ? <span className="inline-flex items-center gap-1.5"><User size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />{session.member}</span>
                  : <span className="inline-flex items-center gap-1.5"><Users size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />{session.attendees} / {session.maxAttendees} {t('TEXT_ENROLLED')}</span>}
                {(session.location || session.room) && (
                  <>
                    <span aria-hidden="true">•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                      {[session.location, session.room].filter(Boolean).join(' · ')}
                    </span>
                  </>
                )}
              </div>
              {session.trainerNotes && (
                <p className="mt-1.5 text-xs text-text-secondary line-clamp-2">{session.trainerNotes}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-3 w-full lg:w-auto pt-3 lg:pt-0 border-t border-border lg:border-none shrink-0">
            {session.status === TRAINER_SESSIONS_SESSION_STATUS.UPCOMING && (
              <div className="flex flex-wrap items-center gap-2">
                {session.type === TRAINER_SESSIONS_SESSION_TYPE.PT && (
                  <button
                    type="button"
                    onClick={() => onStartLiveWorkout(session)}
                    className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-border bg-info-bg text-info-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                    data-testid={`trainer_sessions-live-workout-${session.id}`}
                  >
                    <Dumbbell size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" /> {t('TEXT_CS_TRACK_LIVE')}
                  </button>
                )}
                <button type="button" onClick={() => onEditSession(session)} className="min-w-11 min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-warning-bg text-warning-text hover:bg-surface-hover text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={t('TEXT_EDIT_SESSION_ARIA', { title: session.title })} data-testid={`trainer_sessions-sessions-edit-${session.id}`}>
                  <Pencil size={18} strokeWidth={2} aria-hidden="true" />{t('TEXT_EDIT')}
                </button>
                <button type="button" onClick={() => onNoShowSession(session.id)} disabled={markNoShowSessionPending} className="min-w-11 min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-danger-bg text-danger-text hover:bg-surface-hover text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer" data-testid={`trainer_sessions-sessions-no-show-${session.id}`}>
                  {markNoShowSessionPending ? <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />{t('TEXT_MARKING_NO_SHOW')}</> : t('TEXT_NO_SHOW')}
                </button>
                <button type="button" onClick={() => onCancelSession(session.id)} disabled={cancelSessionPending} className="min-w-11 min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-danger-bg text-danger-text hover:bg-surface-hover text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer" data-testid={`trainer_sessions-sessions-cancel-${session.id}`}>
                  <XCircle size={18} strokeWidth={2} aria-hidden="true" />{cancelSessionPending ? <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />{t('TEXT_CANCELLING')}</> : t('TEXT_CANCEL_SESSION')}
                </button>
                <button type="button" onClick={() => onAttendanceSession(session)} className="min-h-11 text-xs font-semibold text-on-primary bg-primary px-4 py-2 rounded-xl hover:bg-primary-hover shadow-sm motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid={`trainer_sessions-sessions-attendance-${session.id}`}>
                  {t('TEXT_MARK_ATTENDANCE')}
                </button>
              </div>
            )}
            <span className={`inline-flex items-center self-start sm:self-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${TRAINER_SESSIONS_SESSION_STATUS_STYLES[session.status]}`} data-testid={`trainer_sessions-sessions-main-status-${session.id}`}>
              {session.status === TRAINER_SESSIONS_SESSION_STATUS.COMPLETED && <CheckCircle size={18} strokeWidth={2} aria-hidden="true" />}
              {session.status === TRAINER_SESSIONS_SESSION_STATUS.NO_SHOW && <XCircle size={18} strokeWidth={2} aria-hidden="true" />}
              {t(session.status === TRAINER_SESSIONS_SESSION_STATUS.UPCOMING ? 'TEXT_UPCOMING' : session.status === TRAINER_SESSIONS_SESSION_STATUS.COMPLETED ? 'TEXT_COMPLETED' : 'TEXT_NO_SHOW')}
            </span>
          </div>
        </div>
      ))}

      {totalFilteredCount === 0 && <TrainerSessionsEmptyState onSchedule={onSchedule} />}

      {totalSessionsPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-text-secondary">
          <span>
            {t('TEXT_CS_SHOWING_RANGE', {
              start: (safeSessionsPage - 1) * sessionsPerPage + 1,
              end: Math.min(safeSessionsPage * sessionsPerPage, totalFilteredCount),
              total: totalFilteredCount,
            })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeSessionsPage <= 1}
              onClick={() => onPageChange(Math.max(1, safeSessionsPage - 1))}
              className="min-h-11 inline-flex items-center gap-1 rounded-lg border border-border bg-input px-3 py-1 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_CS_PREV')}
            </button>
            <span className="font-medium text-text-primary">{t('TEXT_CS_PAGE_COUNT', { page: safeSessionsPage, total: totalSessionsPages })}</span>
            <button
              type="button"
              disabled={safeSessionsPage >= totalSessionsPages}
              onClick={() => onPageChange(Math.min(totalSessionsPages, safeSessionsPage + 1))}
              className="min-h-11 inline-flex items-center gap-1 rounded-lg border border-border bg-input px-3 py-1 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 cursor-pointer"
            >
              {t('TEXT_CS_NEXT')} <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
