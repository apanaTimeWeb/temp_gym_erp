// RESPONSIBILITY: Owns typed props contracts for QuickViewModal and FilterBar.
import type { TrainerProgressTrackingProgressEntry } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingTypes';

export interface TrainerCoachingIndividualProgressQuickViewModalProps {
  entry: TrainerProgressTrackingProgressEntry | null;
  onClose: () => void;
  onEdit: (entry: TrainerProgressTrackingProgressEntry) => void;
}

export interface TrainerCoachingIndividualProgressProgressTrackingFilterBarProps {
  dateRangeFilter: 'all' | '30d' | '3m' | '6m' | 'this_year';
  setDateRangeFilter: (val: 'all' | '30d' | '3m' | '6m' | 'this_year') => void;
  bmiCategoryFilter: 'all' | 'normal' | 'overweight' | 'underweight' | 'body_fat';
  setBmiCategoryFilter: (val: 'all' | 'normal' | 'overweight' | 'underweight' | 'body_fat') => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filteredCount: number;
  totalEntries: number;
  onExportCsv?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}
