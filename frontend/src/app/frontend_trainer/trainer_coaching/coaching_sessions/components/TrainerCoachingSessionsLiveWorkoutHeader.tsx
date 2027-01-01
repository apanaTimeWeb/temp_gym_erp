"use client";
// RESPONSIBILITY: Header for Live Workout Floor Tracker dialog with elapsed stopwatch controls.
import { Dumbbell, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TrainerSessionsTrainerSession } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsTypes';

interface LiveWorkoutHeaderProps {
  session: TrainerSessionsTrainerSession;
  secondsElapsed: number;
  isTimerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onClose: () => void;
  formatTimer: (totalSeconds: number) => string;
}

export function TrainerCoachingSessionsLiveWorkoutHeader({
  session,
  secondsElapsed,
  isTimerRunning,
  onToggleTimer,
  onResetTimer,
  onClose,
  formatTimer,
}: LiveWorkoutHeaderProps) {
  const t = useTranslations('TRAINER_SESSIONS');

  return (
    <div className="p-4 sm:p-5 border-b border-border bg-overlay flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center shrink-0">
          <Dumbbell size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text motion-safe:animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-danger inline-block" /> {t('TEXT_CS_LIVE_TRACKER')}
            </span>
            <span className="text-xs text-text-secondary">{session.member || t('TEXT_CS_CLIENT_PT_SESSION')}</span>
          </div>
          <h2 id="live-workout-modal-title" className="text-lg font-bold text-text-primary">
            {session.title}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Stopwatch Badge */}
        <div className="flex items-center gap-2 bg-card border border-border px-3.5 py-1.5 rounded-xl font-mono text-base font-bold text-text-primary shadow-sm">
          <span className="text-text-secondary text-xs font-sans uppercase">{t('TEXT_CS_ELAPSED')}</span>
          <span>{formatTimer(secondsElapsed)}</span>
          <button
            type="button"
            onClick={onToggleTimer}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-text-secondary hover:text-primary-text hover:bg-input motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring cursor-pointer"
            title={isTimerRunning ? t('TEXT_CS_PAUSE_TIMER') : t('TEXT_CS_RESUME_TIMER')}
            aria-label={isTimerRunning ? t('TEXT_CS_PAUSE_TIMER') : t('TEXT_CS_RESUME_TIMER')}
          >
            {isTimerRunning ? <Pause size={18} strokeWidth={2} aria-hidden="true" /> : <Play size={18} strokeWidth={2} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={onResetTimer}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-text-secondary hover:text-primary-text hover:bg-input motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring cursor-pointer"
            title={t('TEXT_CS_RESET_TIMER')}
            aria-label={t('TEXT_CS_RESET_TIMER')}
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text rounded-lg hover:bg-input motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          aria-label={t('TEXT_CS_CLOSE_MODAL')}
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
