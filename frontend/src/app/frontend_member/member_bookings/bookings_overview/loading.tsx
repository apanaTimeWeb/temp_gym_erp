export default function MemberBookingsLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-8 w-64 rounded-lg bg-surface-hover motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="h-36 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
        <div className="h-36 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
