// RESPONSIBILITY: Renders the loading fallback skeleton for the referrals_rewards route.
const REFERRAL_SKELETON_KEYS = [
  'referral-loading-skeleton-1',
  'referral-loading-skeleton-2',
  'referral-loading-skeleton-3',
  'referral-loading-skeleton-4',
] as const;

/** Renders the route-segment skeleton matching header, KPIs, and referrals table. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="min-h-full pb-10">
      <div className="px-6 pt-6 pb-0 flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-skeleton-base rounded-md motion-safe:animate-pulse border border-border" />
          <div className="h-4 w-64 bg-card rounded-md motion-safe:animate-pulse border border-border" />
        </div>
        <div className="h-10 w-32 bg-card rounded-lg motion-safe:animate-pulse border border-border" />
      </div>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {REFERRAL_SKELETON_KEYS.map((key) => (
            <div key={key} className="h-28 bg-card rounded-xl border border-border motion-safe:animate-pulse" />
          ))}
        </div>
        <div className="min-h-96 bg-card rounded-xl border border-border motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
