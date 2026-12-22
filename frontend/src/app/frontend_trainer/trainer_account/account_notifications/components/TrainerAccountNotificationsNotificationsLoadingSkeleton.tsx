"use client";
// RESPONSIBILITY: Structural loading skeleton matching the notifications page geometry.
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsTrainerInfrastructureSkeletonBlock';
/**
 * @description Structural loading skeleton matching the notifications page geometry.
 * @dependencies Consumes owning-module props/state and localized UI configuration.
 * @edge-case Preserves the owning feature’s loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
/**
 * @description Renders the notifications feature's structural loading skeleton without introducing fake business data.
 * @dependencies Uses only documented notifications module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Does not expose fake business records while data is unavailable.
 */
export default function TrainerNotificationsLoadingSkeleton() {
  return (
    <div data-testid="trainer_notifications-loading-skeleton" className="contents">
      <div className="space-y-6">
        <TrainerInfrastructureSkeletonBlock className="h-28 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <TrainerInfrastructureSkeletonBlock key={`skeleton-kpi-${i}`} className="h-24 rounded-2xl" />
          ))}
        </div>
        <TrainerInfrastructureSkeletonBlock className="h-16 rounded-2xl" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <TrainerInfrastructureSkeletonBlock key={`skeleton-row-${i}`} className="h-20 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
