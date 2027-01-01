// RESPONSIBILITY: Props contracts for Workout Plans QuickViewModal and ModalForm.
import type { Control, FieldErrors, UseFormHandleSubmit, UseFormRegister } from 'react-hook-form';
import type {
  TrainerWorkoutCreateWorkoutFormValues,
  TrainerWorkoutWorkout,
} from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansTypes';

export interface TrainerCoachingWorkoutPlansQuickViewModalProps {
  plan: TrainerWorkoutWorkout | null;
  onClose: () => void;
  onEdit: (id: string) => void;
  onAssign: (plan: TrainerWorkoutWorkout) => void;
  onClone?: (plan: TrainerWorkoutWorkout) => void;
}

export interface TrainerCoachingWorkoutPlansModalFormProps {
  control: Control<TrainerWorkoutCreateWorkoutFormValues>;
  register: UseFormRegister<TrainerWorkoutCreateWorkoutFormValues>;
  errors: FieldErrors<TrainerWorkoutCreateWorkoutFormValues>;
  handleSubmit: UseFormHandleSubmit<TrainerWorkoutCreateWorkoutFormValues>;
  onSubmitForm: (data: TrainerWorkoutCreateWorkoutFormValues) => Promise<void>;
  onCancel: () => void;
  isSaving: boolean;
}
