"use client";
// RESPONSIBILITY: Live gym floor workout session logger for personal trainers tracking sets, reps, weight, RPE, and live notes in real time.
// DATA FLOW: Selected session → live timer & set-by-set exercise state → trainer completion → session marked complete.

import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/hooks/TrainerCoachingSessionsuseTrainerInfrastructureDialogFocusTrap';
import type { TrainerSessionsTrainerSession, LiveWorkoutExercise, LiveWorkoutSet } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsTypes';
import { TrainerCoachingSessionsLiveWorkoutExerciseCard } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsLiveWorkoutExerciseCard';
import { TrainerCoachingSessionsLiveWorkoutFooter } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsLiveWorkoutFooter';
import { TrainerCoachingSessionsLiveWorkoutHeader } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsLiveWorkoutHeader';

interface TrainerCoachingSessionsLiveWorkoutModalProps {
  session: TrainerSessionsTrainerSession;
  onClose: () => void;
  onComplete: (loggedData: { durationMinutes: number; exercises: LiveWorkoutExercise[]; notes: string }) => Promise<void>;
  testId?: string;
}

export default function TrainerCoachingSessionsLiveWorkoutModal({
  session,
  onClose,
  onComplete,
  testId = 'trainer-sessions-live-workout-modal',
}: TrainerCoachingSessionsLiveWorkoutModalProps) {
  const t = useTranslations('TRAINER_SESSIONS');
  const [exercises, setExercises] = useState<LiveWorkoutExercise[]>([]);
  const [notes, setNotes] = useState('');
  const [newExerciseName, setNewExerciseName] = useState('');
  const [isAddingExercise, setIsAddingExercise] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useTrainerInfrastructureDialogFocusTrap({
    isOpen: true,
    dialogRef,
    onEscape: () => {
      if (!isSaving) onClose();
    },
  });

  // Live session stopwatch timer
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  const formatTimer = (totalSeconds: number) =>
    `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;

  const toggleSetCompleted = (exerciseId: string, setId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, completed: !s.completed } : s)),
        };
      })
    );
  };

  const updateSetValue = (
    exerciseId: string,
    setId: string,
    field: 'actualWeightKg' | 'actualReps' | 'rpe',
    value: number
  ) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, [field]: value } : s)),
        };
      })
    );
  };

  const addSetToExercise = (exerciseId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        const newSetNumber = ex.sets.length + 1;
        const newSet: LiveWorkoutSet = {
          id: `s-${ex.id}-${newSetNumber}-${Date.now()}`,
          setNumber: newSetNumber,
          targetWeightKg: lastSet ? lastSet.targetWeightKg : 20,
          actualWeightKg: lastSet ? lastSet.actualWeightKg : 20,
          targetReps: lastSet ? lastSet.targetReps : 10,
          actualReps: lastSet ? lastSet.actualReps : 10,
          rpe: 8,
          completed: false,
        };
        return {
          ...ex,
          sets: [...ex.sets, newSet],
        };
      })
    );
  };

  const removeSetFromExercise = (exerciseId: string, setId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        return {
          ...ex,
          sets: ex.sets.filter((s) => s.id !== setId),
        };
      })
    );
  };

  const handleAddNewExercise = () => {
    if (!newExerciseName.trim()) return;
    const newEx: LiveWorkoutExercise = {
      id: `ex-${Date.now()}`,
      name: newExerciseName.trim(),
      targetSets: 3,
      sets: [
        { id: `s-${Date.now()}-1`, setNumber: 1, targetWeightKg: 20, actualWeightKg: 20, targetReps: 10, actualReps: 10, rpe: 7, completed: false },
        { id: `s-${Date.now()}-2`, setNumber: 2, targetWeightKg: 20, actualWeightKg: 20, targetReps: 10, actualReps: 10, rpe: 8, completed: false },
        { id: `s-${Date.now()}-3`, setNumber: 3, targetWeightKg: 20, actualWeightKg: 20, targetReps: 10, actualReps: 10, rpe: 8, completed: false },
      ],
    };
    setExercises((prev) => [...prev, newEx]);
    setNewExerciseName('');
    setIsAddingExercise(false);
  };

  const handleCompleteWorkout = async () => {
    setIsSaving(true);
    try {
      await onComplete({
        durationMinutes: Math.max(1, Math.round(secondsElapsed / 60)),
        exercises,
        notes,
      });
      onClose();
    } catch {
      // Handled by parent notification
    } finally {
      setIsSaving(false);
    }
  };

  const totalSetsCompleted = exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.completed).length, 0);
  const totalSets = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const completionPercent = totalSets > 0 ? Math.round((totalSetsCompleted / totalSets) * 100) : 0;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      data-testid={testId}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="live-workout-modal-title"
        className="bg-overlay border border-border rounded-2xl w-full max-w-4xl max-h-dialog-desktop flex flex-col shadow-dialog overflow-hidden my-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {/* Header with Live Timer */}
        <TrainerCoachingSessionsLiveWorkoutHeader
          session={session}
          secondsElapsed={secondsElapsed}
          isTimerRunning={isTimerRunning}
          onToggleTimer={() => setIsTimerRunning((prev) => !prev)}
          onResetTimer={() => setSecondsElapsed(0)}
          onClose={onClose}
          formatTimer={formatTimer}
        />

        {/* Progress Bar Banner */}
        <div className="px-6 py-2.5 bg-input border-b border-border flex items-center justify-between gap-3 text-xs text-text-secondary">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-text-primary">{t('TEXT_CS_SETS_PROGRESS')}</span>
            <span>
              {t('TEXT_CS_SETS_LOGGED_SUMMARY', { completed: totalSetsCompleted, total: totalSets, percent: completionPercent })}
            </span>
          </div>
          <progress
            value={totalSetsCompleted}
            max={Math.max(1, totalSets)}
            aria-label={t('TEXT_CS_SETS_PROGRESS')}
            className="w-32 h-2 rounded-full overflow-hidden accent-success"
          />
        </div>

        {/* Exercises Scroll Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {exercises.map((exercise, exIndex) => (
            <TrainerCoachingSessionsLiveWorkoutExerciseCard
              key={exercise.id}
              exercise={exercise}
              exIndex={exIndex}
              onAddSet={addSetToExercise}
              onToggleSetCompleted={toggleSetCompleted}
              onUpdateSetValue={updateSetValue}
              onRemoveSet={removeSetFromExercise}
            />
          ))}

          {/* Add Exercise Inline Form */}
          {isAddingExercise ? (
            <div className="bg-floating border border-dashed border-border rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-center">
              <input
                type="text"
                maxLength={120}
                placeholder={t('TEXT_CS_NEW_EXERCISE_PLACEHOLDER')}
                value={newExerciseName}
                onChange={(e) => setNewExerciseName(e.target.value)}
                className="flex-1 min-h-11 px-3 py-2 bg-card border border-border-input rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                autoFocus
              />
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleAddNewExercise}
                  className="min-h-11 px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:bg-primary-hover cursor-pointer"
                >
                  {t('TEXT_CS_ADD_EXERCISE')}
                </button>
                <button
                  type="button"
                  onClick={() => { setIsAddingExercise(false); setNewExerciseName(''); }}
                  className="min-h-11 px-3 py-2 border border-border rounded-lg text-xs font-medium text-text-secondary hover:bg-input cursor-pointer"
                >
                  {t('TEXT_CANCEL')}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddingExercise(true)}
              className="min-h-11 w-full py-3 border border-dashed border-border rounded-xl text-sm font-semibold text-text-secondary hover:text-primary-text hover:border-border-focus motion-safe:transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <Plus size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_CS_ADD_EXERCISE_TO_LIVE')}
            </button>
          )}

          {/* Live Trainer Notes */}
          <div className="space-y-1.5">
            <label htmlFor="live-session-notes" className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              {t('TEXT_CS_LIVE_NOTES_LABEL')}
            </label>
            <textarea
              id="live-session-notes"
              rows={2}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('TEXT_CS_LIVE_NOTES_PLACEHOLDER')}
              className="w-full px-3 py-2 rounded-xl bg-floating border border-border-input text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
        </div>

        <TrainerCoachingSessionsLiveWorkoutFooter
          isSaving={isSaving}
          onClose={onClose}
          onComplete={handleCompleteWorkout}
        />
      </div>
    </div>
  );
}

