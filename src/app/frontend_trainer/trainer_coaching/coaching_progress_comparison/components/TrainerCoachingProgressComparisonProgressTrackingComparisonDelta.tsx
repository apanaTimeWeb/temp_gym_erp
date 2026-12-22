"use client";
// RESPONSIBILITY: Renders one comparison delta value with semantic trend styling.
import { useLocale } from 'next-intl';

import { displayValue } from '@/lib/display_value';
import { TrainerProgressTrackingFormatNumber } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonProgressTrackingDisplayFormatters';
import type { TrainerProgressTrackingComparisonDeltaProps } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingComparisonDeltaProps';

export default function TrainerProgressTrackingComparisonDelta({ value, lowerIsBetter }: TrainerProgressTrackingComparisonDeltaProps) {
  const locale = useLocale();
  if (value === null || !Number.isFinite(value)) return <span className="text-text-secondary">{displayValue(null)}</span>;
  const positive = lowerIsBetter ? value < 0 : value > 0;
  const neutral = value === 0;
  const sign = value > 0 ? '+' : '';
  return (
    <span className={neutral ? 'text-text-secondary' : positive ? 'text-success-text font-semibold' : 'text-danger-text font-semibold'}>
      {sign}{TrainerProgressTrackingFormatNumber(value, locale)}
    </span>
  );
}
