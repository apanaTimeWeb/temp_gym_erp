// RESPONSIBILITY: Props contract for TrainerCoachingProgressComparisonQuickViewModal.
import type { TrainerProgressTrackingComparisonMemberSnapshot } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingTypes';

export interface TrainerCoachingProgressComparisonQuickViewModalProps {
  snapshot: TrainerProgressTrackingComparisonMemberSnapshot | null;
  onClose: () => void;
}
