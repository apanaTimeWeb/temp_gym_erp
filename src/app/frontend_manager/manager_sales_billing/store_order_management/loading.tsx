// RESPONSIBILITY: Renders route-segment skeleton while store order management data loads.
export default function StoreOrderManagementMainLoading() {
  return (
    <div role="status" aria-busy="true" className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="h-20 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <div className="h-20 rounded-xl border border-border bg-card motion-safe:animate-pulse" />
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={`skeleton-${row}`} className="h-14 border-b border-border px-4 flex items-center gap-4 motion-safe:animate-pulse">
            <div className="h-4 w-20 bg-skeleton-base rounded" />
            <div className="h-4 w-24 bg-skeleton-highlight rounded" />
            <div className="h-4 w-16 bg-skeleton-base rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
