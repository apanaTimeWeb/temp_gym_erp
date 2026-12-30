"use client";
// RESPONSIBILITY: Renders one SaaS subscription plan comparison card and its upgrade action.
// DATA FLOW: feature data/state and user input → AdminSubscriptionsManagementPlanCard → accessible UI/events routed to owning hooks (admin_subscriptions/subscriptions_plans/components/plan_cards/AdminSubscriptionsManagementPlanCard.tsx)

import { ADMIN_SUBSCRIPTIONS_ROUTES } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/config/admin_billing_subscription_plans.url_config';
import { useLocale, useTranslations } from 'next-intl';
import { Star, CheckCircle, Zap } from 'lucide-react';
import { AdminSubscriptionsFormatCurrency } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/utils/AdminBillingSubscriptionPlansFormatCurrency';
import { PLAN_TIER_STYLES } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/constants/AdminBillingSubscriptionPlansConstants';
import type { AdminSubscriptionsPlanCardProps } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/types/AdminBillingSubscriptionPlansPlanCardPropsTypes';
/**
 * AdminSubscriptionsManagementPlanCard renders the admin subscriptions plan card UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminSubscriptionsManagementPlanCard: Renders one SaaS subscription plan comparison card and its upgrade action.
 * @dependencies Consumes AdminSubscriptionsFormatCurrency, admin_billing_subscription_plans.url_config, AdminSubscriptionsConstants.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminSubscriptionsManagementPlanCard({ plan, onUpgrade, upgrading }: AdminSubscriptionsPlanCardProps) {
  const locale = useLocale();
  const t = useTranslations();

  const style = PLAN_TIER_STYLES[plan.tier];
  const fmt = (v: number) => v === 0 ? t('subscriptions.AdminSubscriptionsPlanCard.customPrice') : AdminSubscriptionsFormatCurrency(v, plan.currency, locale);

  return (
    <div className={`relative bg-card border rounded-xl p-5 flex flex-col gap-4 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1 hover:shadow-card ${plan.isCurrent ? 'border-primary shadow-card' : 'border-border'}`}>
      {plan.isPopular && (
        <div className="absolute -top-3 inset-x-0 flex justify-center">
          <span className="flex items-center gap-1 px-3 py-1 bg-primary-subtle text-primary-text text-xs font-bold rounded-full shadow-card border border-border" data-testid={`subscriptions-management-subscriptions-management-plan-card-popular-badge-${plan.id}`}>
            <Star size={18} fill="currentColor" aria-hidden="true" strokeWidth={2} /> {t('subscriptions.AdminSubscriptionsPlanCard.text_385b4b232f')}</span>
        </div>
      )}
      {plan.isCurrent && (
        <div className="absolute top-3 end-3">
          <span className="px-2 py-0.5 bg-success-bg text-success-text text-xs font-bold rounded-full border border-border" data-testid="admin_subscriptions-adminsubscriptionsplancards-status-1">{t('subscriptions.AdminSubscriptionsPlanCard.text_4fc0e2bc80')}</span>
        </div>
      )}

      <div>
        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${style?.bg ?? ''} ${style?.text ?? ''}`} data-testid={`subscriptions-management-subscriptions-management-plan-card-tier-badge-${plan.id}`}>{plan.name}</span>
        <div className="mt-3">
          <span className="text-3xl font-bold text-text-primary tabular-nums">{fmt(plan.monthlyPrice)}</span>
          {plan.monthlyPrice > 0 && (
            <span className="text-secondary text-sm">
              {plan.billingCycle === 'annual'
                ? t('subscriptions.AdminSubscriptionsPlanCard.text_perYear')
                : t('subscriptions.AdminSubscriptionsPlanCard.text_ab0cc39294')}
            </span>
          )}
        </div>
        {plan.monthlyPrice > 0 && plan.annualPrice > 0 && plan.billingCycle !== 'annual' && (
          <p className="text-xs text-success-text mt-1">{t('subscriptions.AdminSubscriptionsPlanCard.text_1758356db2')} {fmt(plan.annualPrice)}{t('subscriptions.AdminSubscriptionsPlanCard.text_6f3c17a871')}</p>
        )}
      </div>

      <ul className="space-y-2 flex-1">
        {plan.gymLimit > 0 && (
          <li className="flex items-start gap-2 text-sm text-secondary font-medium">
            <CheckCircle size={18} className="text-success-text shrink-0 mt-0.5" aria-hidden="true" strokeWidth={2} />
            <span>{t('admin_billing_subscription_plans.upToGymBranches', { count: plan.gymLimit })}</span>
          </li>
        )}
        {plan.memberLimit > 0 && (
          <li className="flex items-start gap-2 text-sm text-secondary font-medium">
            <CheckCircle size={18} className="text-success-text shrink-0 mt-0.5" aria-hidden="true" strokeWidth={2} />
            <span>{t('admin_billing_subscription_plans.upToActiveMembers', { count: plan.memberLimit })}</span>
          </li>
        )}
        {plan.staffLimit > 0 && (
          <li className="flex items-start gap-2 text-sm text-secondary font-medium">
            <CheckCircle size={18} className="text-success-text shrink-0 mt-0.5" aria-hidden="true" strokeWidth={2} />
            <span>{t('admin_billing_subscription_plans.upToStaffAccounts', { count: plan.staffLimit })}</span>
          </li>
        )}
        {plan.features.map((f, featIdx) => (
          <li key={`${plan.id}-${featIdx}`} className="flex items-start gap-2 text-sm text-secondary">
            <CheckCircle size={18} className="text-success-text shrink-0 mt-0.5" aria-hidden="true" strokeWidth={2} />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      {plan.isCurrent ? (
        <div className="min-h-11 flex items-center justify-center py-2.5 text-center text-sm font-semibold text-text-primary border border-border rounded-xl bg-surface-hover">
          {t('subscriptions.AdminSubscriptionsPlanCard.text_52ec63b267')}</div>
      ) : plan.tier === 'enterprise' ? (
        <a
          href={ADMIN_SUBSCRIPTIONS_ROUTES.salesEmail}
          className="min-h-11 min-w-11 inline-flex items-center justify-center py-2.5 text-center text-sm font-semibold text-text-primary border border-border rounded-xl hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
         data-testid="admin_subscriptions-admin_subscriptions-plan-card-navigate">
          {t('subscriptions.AdminSubscriptionsPlanCard.text_7a0a9bd139')}</a>
      ) : (
        <button type="button"
          onClick={() => onUpgrade(plan.id, plan.name)}
          disabled={upgrading}
          className="py-2.5 px-4 text-sm font-semibold bg-primary text-on-primary rounded-xl hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base ease-in-out flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95"
         data-testid="admin_subscriptions-admin_subscriptions-plan-card-click">
          <Zap size={18} aria-hidden="true" strokeWidth={2} /> {t('subscriptions.AdminSubscriptionsPlanCard.text_216133f9a1')} {plan.name}
        </button>
      )}
    </div>
  );
}
