export default function AuthPasswordResetLoading() {
  return (
    <main className="min-h-screen bg-page flex items-center justify-center p-4" aria-busy="true">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-hover motion-safe:animate-pulse" />
          <div className="space-y-2 flex-1">
            <div className="h-5 w-40 rounded bg-surface-hover motion-safe:animate-pulse" />
            <div className="h-3 w-56 rounded bg-surface-hover motion-safe:animate-pulse" />
          </div>
        </div>
        <div className="h-11 w-full rounded-xl bg-surface-hover motion-safe:animate-pulse" />
        <div className="h-11 w-full rounded-xl bg-surface-hover motion-safe:animate-pulse" />
      </div>
    </main>
  );
}
