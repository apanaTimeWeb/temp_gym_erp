// RESPONSIBILITY: Next.js loading skeleton for /frontend_manager/manager_schedule_personal_training/pt_assignments.
const LOADING_CARD_KEYS = ['pt-card-primary', 'pt-card-secondary', 'pt-card-tertiary'] as const;

/** @description Route-level ManagerPtAssignmentsLoading skeleton preserving layout stability while pending. */
export default function ManagerPtAssignmentsLoading() {
  return (
    <div className="w-full space-y-6" role="status" aria-busy="true">
      <div className="h-8 w-48 bg-skeleton-base motion-safe:animate-pulse rounded" />
      <div className="h-12 w-96 max-w-full bg-skeleton-base motion-safe:animate-pulse rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {LOADING_CARD_KEYS.map((cardKey) => (
          <div key={cardKey} className="bg-card border border-border rounded-xl p-5 space-y-3">
            <div className="h-5 w-32 bg-skeleton-base motion-safe:animate-pulse rounded" />
            <div className="h-8 w-20 bg-skeleton-base motion-safe:animate-pulse rounded" />
            <div className="h-4 w-full bg-skeleton-base motion-safe:animate-pulse rounded" />
            <div className="h-10 w-full bg-skeleton-base motion-safe:animate-pulse rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
