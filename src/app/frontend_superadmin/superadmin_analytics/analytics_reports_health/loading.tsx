// RESPONSIBILITY: Route-level loading skeleton for analytics_reports_health using semantic tokens.

export default function Loading() {
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label="Loading tenant health report"
      className="space-y-6 motion-safe:animate-pulse"
    >
      <div aria-hidden="true" className="h-20 rounded-2xl border border-border bg-skeleton-base" />
      <div aria-hidden="true" className="h-16 rounded-2xl border border-border bg-skeleton-base" />
      <div aria-hidden="true" className="h-80 rounded-2xl border border-border bg-skeleton-base" />
    </section>
  );
}
