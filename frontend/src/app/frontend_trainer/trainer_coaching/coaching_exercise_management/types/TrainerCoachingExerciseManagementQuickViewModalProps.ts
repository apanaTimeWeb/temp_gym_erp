// RESPONSIBILITY: Owns the typed props contract for the Exercise quick-view modal.
import type { TrainerWorkoutExercise } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementTypes';

export interface TrainerCoachingExerciseManagementQuickViewModalProps {
  exercise: TrainerWorkoutExercise | null;
  onClose: () => void;
  onEdit: (id: string) => void;
}
