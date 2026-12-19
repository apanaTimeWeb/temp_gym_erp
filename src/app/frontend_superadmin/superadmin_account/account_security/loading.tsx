// RESPONSIBILITY: Layout-matched route loading skeleton for account_security.

/**
 * @description Renders the full-page skeleton matching the security header and password/2FA sections.
 * @dependencies Consumes semantic skeleton tokens and motion-safe pulse utilities only.
 * @edge-case Preserves explicit dimensions to keep CLS < 0.1 during route transitions.
 */
export default function SuperadminAccountSecurityLoading() {
  return (
    <div
      data-testid="superadmin_account_security-loading-state"
      className="space-y-5"
      role="status"
      aria-busy="true"
    >
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="h-8 w-44 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-11 w-40 max-w-full rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-6">
        <div className="space-y-4">
          <div className="h-6 w-40 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
          {[1, 2, 3].map((row) => (
            <div key={`security-skeleton-${row}`} className="space-y-1.5">
              <div className="h-4 w-32 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
              <div className="h-11 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
            </div>
          ))}
          <div className="flex justify-end">
            <div className="h-11 w-36 max-w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        </div>
        <div className="border-t border-border pt-6 space-y-3">
          <div className="h-6 w-52 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-11 w-full max-w-sm rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-11 w-36 max-w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}
