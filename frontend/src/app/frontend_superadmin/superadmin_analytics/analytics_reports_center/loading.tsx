// RESPONSIBILITY: Route-level loading skeleton for analytics_reports_center using layout-stable semantic tokens.

export default function ReportsLoading() {
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label="Loading reports"
      className="space-y-6 motion-safe:animate-pulse"
    >
      <div aria-hidden="true" className="h-8 w-64 rounded-lg bg-skeleton-base" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {['mrr', 'cancellations', 'health'].map((key) => (
          <div key={key} aria-hidden="true" className="h-28 rounded-2xl border border-border bg-skeleton-base" />
        ))}
      </div>
      <div aria-hidden="true" className="h-80 rounded-2xl border border-border bg-skeleton-base" />
    </section>
  );
}
