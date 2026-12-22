// RESPONSIBILITY: Renders/orchestrates loading for the admin module; UI composition stays here and business/API logic remains in dedicated hooks and APIs.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_finance/finance_subscription_payment_methods/loading.tsx)

import { getTranslations } from 'next-intl/server';

/**
 * AdminSubscriptionsLoading renders the admin subscriptions loading UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default async function AdminSubscriptionsLoading() {
  const t = await getTranslations('subscriptions.AdminSubscriptionsError');
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="p-4 sm:p-6 space-y-5" data-testid="admin_subscriptions-loading-state">
      <span className="sr-only">{t('loadingPaymentMethods')}</span>
      <div aria-hidden="true" className="space-y-5">
        <div className="h-24 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={`subscriptions-skeleton-kpi-${i}`} className="h-24 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`subscriptions-skeleton-card-${i}`} className="h-72 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
          ))}
        </div>
      </div>
    </div>
  );
}
