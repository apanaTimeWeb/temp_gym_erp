export default function MemberPaymentsLoading() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="h-8 w-52 rounded-lg bg-surface-hover motion-safe:animate-pulse" />
      <div className="h-44 w-full rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
    </div>
  );
}
