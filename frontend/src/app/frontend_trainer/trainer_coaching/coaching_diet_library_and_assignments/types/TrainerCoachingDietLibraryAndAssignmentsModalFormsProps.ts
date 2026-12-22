// RESPONSIBILITY: Owns typed props contracts for DietFormModal, MealsSection, DeleteRequestModal, and SelectedChips.
import type { FieldArrayWithId, FieldErrors, UseFormRegister, UseFormWatch } from 'react-hook-form';
import type { TrainerLibraryDietPlanFormValues } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/schemas/TrainerCoachingDietLibraryAndAssignmentsDietFormSchema';
import type {
  TrainerLibraryAssignedMember,
  TrainerLibraryDietPlan,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

export interface TrainerLibraryDietFormModalProps {
  isOpen: boolean;
  plan: TrainerLibraryDietPlan | null;
  templatePlan?: TrainerLibraryDietPlan | null;
  isSaving: boolean;
  errorMessage?: string;
  onClose: () => void;
  onSubmit: (data: TrainerLibraryDietPlanFormValues, idempotencyKey: string) => Promise<void>;
}

export interface TrainerLibraryMealsSectionProps {
  fields: FieldArrayWithId<TrainerLibraryDietPlanFormValues, 'meals', 'id'>[];
  append: (value: { name: string; time: string; items: string; description: string }) => void;
  remove: (index: number) => void;
  register: UseFormRegister<TrainerLibraryDietPlanFormValues>;
  watch: UseFormWatch<TrainerLibraryDietPlanFormValues>;
  errors: FieldErrors<TrainerLibraryDietPlanFormValues>;
}

export interface TrainerLibraryDeleteRequestModalProps {
  isOpen: boolean;
  plan: TrainerLibraryDietPlan | null;
  isSaving: boolean;
  errorMessage?: string;
  onClose: () => void;
  onSubmit: (reason: string, idempotencyKey: string) => Promise<void>;
}

export interface TrainerCoachingDietLibraryAndAssignmentsSelectedChipsProps {
  selectedMemberIds: string[];
  members: TrainerLibraryAssignedMember[];
  onRemoveMember: (id: string) => void;
  onClearAll: () => void;
}
