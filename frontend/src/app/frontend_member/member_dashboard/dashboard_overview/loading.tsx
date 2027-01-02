export default function MemberDashboardLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-14 w-64 rounded-xl bg-surface-hover motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((slot) => (
          <div
            key={slot}
            className="h-28 rounded-2xl border border-border bg-card motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
