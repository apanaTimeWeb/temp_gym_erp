// RESPONSIBILITY: Skeleton loader for the page, conforming to enterprise design rules (bg-skeleton-base).
/**
 * @description Renders Loading within the owning Superadmin feature module.
 * @dependencies Uses only dependencies declared in this module file and documented feature infrastructure.
 * @edge-case Preserves documented loading, empty, error, disabled, retry, and repeated-action behavior.
 */
export default function Loading() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="min-w-0 max-w-full space-y-6 overflow-x-hidden p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 max-w-full">
          <div aria-hidden="true" className="mb-2 h-8 w-64 max-w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
          <div aria-hidden="true" className="h-4 w-96 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
        </div>
        <div aria-hidden="true" className="h-11 w-32 max-w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={`skeleton-${i}`}
            aria-hidden="true"
            className="h-28 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div aria-hidden="true" className="h-14 border-b border-border bg-skeleton-base motion-safe:animate-pulse" />
        <div className="p-0">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={`skeleton-${i}`}
              aria-hidden="true"
              className="h-16 border-b border-border bg-skeleton-highlight motion-safe:animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
