export default function Loading() {
  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div role="status" className="h-32 rounded-2xl bg-skeleton-base motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-4 h-72 rounded-2xl bg-skeleton-base motion-safe:animate-pulse" />
        <div className="xl:col-span-8 h-80 rounded-2xl bg-skeleton-base motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
