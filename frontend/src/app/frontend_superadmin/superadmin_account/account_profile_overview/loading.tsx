// RESPONSIBILITY: Layout-matched route loading skeleton for account_profile_overview.

/**
 * @description Renders the full-page skeleton matching the avatar card and personal form layout.
 * @dependencies Consumes semantic skeleton tokens and motion-safe pulse utilities only.
 * @edge-case Uses explicit heights/widths to preserve CLS < 0.1 during route transitions.
 */
export default function SuperadminAccountProfileOverviewLoading() {
  return (
    <div
      data-testid="superadmin_account_profile-loading-superadmin_account_profile-loading-state"
      className="space-y-6"
      role="status"
      aria-busy="true"
    >
      <div className="space-y-2">
        <div className="h-8 w-40 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-4 w-72 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="lg:col-span-1 bg-card border border-border rounded-xl p-6 flex flex-col items-center gap-4 shadow-card">
          <div className="h-20 w-20 rounded-full bg-skeleton-base motion-safe:animate-pulse" />
          <div className="space-y-2 w-full text-center">
            <div className="h-5 w-32 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse mx-auto" />
            <div className="h-4 w-44 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse mx-auto" />
          </div>
          <div className="h-7 w-28 max-w-full rounded-full bg-skeleton-base motion-safe:animate-pulse" />
          <div className="w-full border-t border-border pt-4 space-y-3">
            {[1, 2, 3].map((row) => (
              <div key={`skeleton-${row}`} className="flex justify-between gap-2">
                <div className="h-4 w-20 rounded bg-skeleton-base motion-safe:animate-pulse" />
                <div className="h-4 w-24 rounded bg-skeleton-base motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bg-card border border-border rounded-xl shadow-card overflow-hidden">
          <div className="p-6 space-y-5">
            {[1, 2, 3].map((field) => (
              <div key={`skeleton-${field}`} className="space-y-1.5">
                <div className="h-4 w-28 rounded bg-skeleton-base motion-safe:animate-pulse" />
                <div className="h-11 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
              </div>
            ))}
            <div className="flex justify-end pt-2">
              <div className="h-11 w-36 max-w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
