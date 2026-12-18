// RESPONSIBILITY: Defines Manager Library domain records, view state, and UI-facing server-state contracts.
import type { ManagerToastType } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/types/ManagerLibraryDietPlansLocalToastTypes';

export type LibraryView = 'diet' | 'exercises' | 'deletion_requests';
export type ManagerLibraryDietPlansNutrientKey = 'calories' | 'protein' | 'carbs' | 'fats';


export interface ManagerLibraryDietPlansViewModel {
  view: LibraryView;
  setView: (view: LibraryView) => void;
  dietPlans: DietPlan[];
  totalDietPlans: number;
  exercises: Exercise[];
  totalExercises: number;
  isPending: boolean;
  isFetching?: boolean;
  isError: boolean;
  errorMessage: string;
  saving: boolean;
  toast: { message: string; type: ManagerToastType } | null;
  search: string;
  debouncedSearch: string;
  setSearch: (value: string) => void;
  clearFilters?: () => void;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  showToast: (message: string, type: ManagerToastType) => void;
  hideToast: () => void;
  loadAll: () => Promise<void>;
  showDietModal: boolean;
  setShowDietModal: (show: boolean) => void;
  editDietId: string | null;
  editDietData: DietPlan | null;
  openAddDiet: () => void;
  openEditDiet: (diet: DietPlan) => void;
  saveDietPlan: (data: Partial<DietPlan>) => Promise<void>;
  deleteDietPlan: (id: string) => Promise<void>;
  pendingDeletions: DietPlan[];
  approveDeletion: (id: string) => Promise<void>;
  rejectDeletion: (id: string) => Promise<void>;
  showExerciseModal: boolean;
  setShowExerciseModal: (show: boolean) => void;
  editExerciseId: string | null;
  editExerciseData: Exercise | null;
  openAddExercise: () => void;
  openEditExercise: (exercise: Exercise) => void;
  saveExercise: (data: Partial<Exercise>) => Promise<void>;
  deleteExercise: (id: string) => Promise<void>;
  clearDietIntentKey?: () => void;
  clearExerciseIntentKey?: () => void;
}

export interface DietMeal {
  time?: string;
  name?: string;
  calories?: number;
  foods?: string[];
}

export interface DietPlan {
  id: string;
  name: string;
  goal: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  description?: string;
  meals: (string | DietMeal)[];
  isActive: boolean;
  deletionRequested?: boolean;
  deletionReason?: string;
  createdBy?: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: string;
  muscleGroup?: string[];
  sets?: number;
  reps?: number;
  duration?: number;
  difficulty: string;
  description?: string;
  videoUrl?: string;
  isActive: boolean;
}
