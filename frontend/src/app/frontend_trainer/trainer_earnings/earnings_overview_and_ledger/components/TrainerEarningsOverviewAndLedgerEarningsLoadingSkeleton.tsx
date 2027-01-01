"use client";
// RESPONSIBILITY: Structural loading skeleton matching the earnings page geometry.
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerTrainerInfrastructureSkeletonBlock';
/**
 * @description Structural loading skeleton matching the earnings page geometry.
 * @dependencies Consumes owning-module props/state and localized UI configuration.
 * @edge-case Preserves the owning feature’s loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
/**
 * @description Renders the earnings feature's structural loading skeleton without introducing fake business data.
 * @dependencies Uses only documented earnings module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Does not expose fake business records while data is unavailable.
 */
const KPI_SLOTS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4', 'kpi-5'] as const;

export default function TrainerEarningsLoadingSkeleton() {
  return (
    <div data-testid="trainer_earnings-loading-skeleton" className="contents">
      <div className="p-4 sm:p-6 space-y-6">
        <TrainerInfrastructureSkeletonBlock className="h-24 rounded-2xl border border-border" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {KPI_SLOTS.map((slot) => (
            <TrainerInfrastructureSkeletonBlock key={slot} className="h-28 rounded-2xl border border-border" />
          ))}
        </div>
        <TrainerInfrastructureSkeletonBlock className="h-56 rounded-2xl border border-border" />
        <TrainerInfrastructureSkeletonBlock className="h-80 rounded-2xl border border-border" />
      </div>
    </div>
  );
}
