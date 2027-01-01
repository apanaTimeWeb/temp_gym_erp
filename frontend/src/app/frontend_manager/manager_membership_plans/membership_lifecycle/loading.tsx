// RESPONSIBILITY: Renders the loading fallback skeleton for the membership_lifecycle route.
const PLAN_LOADING_SKELETON_KEYS = [
  'plan-loading-skeleton-1',
  'plan-loading-skeleton-2',
  'plan-loading-skeleton-3',
  'plan-loading-skeleton-4',
  'plan-loading-skeleton-5',
  'plan-loading-skeleton-6',
] as const;

/** Renders the route-segment skeleton matching the plan cards grid without initiating data fetching. */
export default function Loading() {
  return (
    <div className="min-h-full pb-10" role="status" aria-busy="true">
      <div className="p-6 space-y-6">
        <div className="h-24 bg-skeleton-base rounded-xl motion-safe:animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {PLAN_LOADING_SKELETON_KEYS.map((key) => (
            <div key={key} className="h-64 bg-card rounded-xl motion-safe:animate-pulse border border-border" />
          ))}
        </div>
      </div>
    </div>
  );
}
