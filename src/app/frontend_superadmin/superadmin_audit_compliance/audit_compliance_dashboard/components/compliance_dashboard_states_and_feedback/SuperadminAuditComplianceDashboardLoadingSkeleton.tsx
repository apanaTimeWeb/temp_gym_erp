// RESPONSIBILITY: Accessible layout-stable loading skeleton for audit_compliance_dashboard.

export default function SuperadminAuditComplianceDashboardLoadingSkeleton() {
  return (
    <div
      className="min-w-0 max-w-full overflow-x-hidden space-y-6"
      role="status"
      aria-busy="true"
      aria-label="Loading tax and compliance overview"
      data-testid="superadmin-compliance-loading"
    >
      <div aria-hidden="true" className="h-12 w-72 max-w-full rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            aria-hidden="true"
            className="h-28 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div
          aria-hidden="true"
          className="h-80 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
        />
        <div
          aria-hidden="true"
          className="h-80 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
        />
      </div>
      <div
        aria-hidden="true"
        className="h-72 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
      />
    </div>
  );
}
