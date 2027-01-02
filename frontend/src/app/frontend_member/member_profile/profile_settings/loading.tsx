export default function MemberProfileLoading() {
  return (
    <div className="max-w-xl space-y-5" aria-busy="true">
      <div className="h-12 w-56 rounded-lg bg-surface-hover motion-safe:animate-pulse" />
      <div className="h-80 w-full rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
    </div>
  );
}
