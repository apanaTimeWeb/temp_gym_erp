export default function Loading() {
  return (
    <div className="p-6">
      <div role="status" className="min-h-40 rounded-2xl bg-skeleton-base motion-safe:animate-pulse" />
    </div>
  );
}
