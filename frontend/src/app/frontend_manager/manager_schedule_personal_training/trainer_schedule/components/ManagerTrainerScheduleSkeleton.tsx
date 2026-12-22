// RESPONSIBILITY: Renders ManagerTrainerScheduleSkeleton's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
const SCHEDULE_SKELETON_KPI_KEYS = ['sched-kpi-1', 'sched-kpi-2', 'sched-kpi-3', 'sched-kpi-4'] as const;

/** @description Skeleton loader for the Schedule module preserving layout dimensions while pending. */
export default function ManagerTrainerScheduleSkeleton() {
  return (
    <div className="min-h-full pb-10 motion-safe:animate-pulse motion-reduce:animate-none" role="status" aria-busy="true">
      <div className="px-6 py-5 border-b border-border bg-card">
        <div className="h-6 w-48 bg-skeleton-highlight rounded mb-2" />
        <div className="h-4 w-96 max-w-full bg-skeleton-base rounded" />
      </div>

      <div className="p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SCHEDULE_SKELETON_KPI_KEYS.map((key) => (
            <div key={key} className="h-28 bg-skeleton-base rounded-xl border border-border" />
          ))}
        </div>
        <div className="flex justify-between items-center h-10">
          <div className="h-10 w-72 max-w-full bg-skeleton-base rounded-lg border border-border" />
          <div className="h-10 w-32 bg-skeleton-base rounded-lg border border-border hidden sm:block" />
        </div>
        <div className="h-96 bg-skeleton-base rounded-xl border border-border" />
      </div>
    </div>
  );
}
