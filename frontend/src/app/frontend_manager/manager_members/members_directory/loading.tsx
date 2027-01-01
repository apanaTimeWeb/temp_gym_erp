// RESPONSIBILITY: Renders the loading fallback skeleton for the members directory route.
import ManagerTableSkeleton from '@/components/ui/manager_table_skeleton/ManagerTableSkeleton';

const KPI_SKELETON_KEYS = [
  'kpi-skeleton-1',
  'kpi-skeleton-2',
  'kpi-skeleton-3',
  'kpi-skeleton-4',
] as const;

/**
 * @description Renders the route-segment skeleton while the module data or route is loading.
 * @dependencies Uses `ManagerTableSkeleton` without initiating data fetching.
 * @edge-case Uses `role="status"` and `aria-busy="true"` with stable string keys.
 */
export default function Loading() {
  return (
    <div className="min-h-dvh flex flex-col p-6 space-y-5 bg-page" role="status" aria-busy="true">
      <div className="h-20 bg-skeleton-base rounded-xl motion-safe:animate-pulse" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {KPI_SKELETON_KEYS.map((key) => (
          <div key={key} className="h-24 bg-card rounded-xl motion-safe:animate-pulse" />
        ))}
      </div>
      <div className="h-16 bg-card rounded-xl motion-safe:animate-pulse" />
      <ManagerTableSkeleton rows={8} />
    </div>
  );
}
