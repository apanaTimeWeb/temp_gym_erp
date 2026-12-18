// RESPONSIBILITY: Renders a membership-plan summary and exposes its plan-specific actions.
'use client';

import { Ban, CheckCircle, Dumbbell, Pencil, Send, Snowflake, Trash2, XCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { ManagerMembershipLifecycleFormatCurrency } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleFormatters';
import ManagerMembershipLifecyclePlanFeatures from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecyclePlanFeatures';
import ManagerMembershipLifecyclePlanPricing from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecyclePlanPricing';
import { MANAGER_MEMBERSHIP_LIFECYCLE_TIER_STYLES } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/constants/manager_membership_lifecycle.constants';
import { useManagerMembershipLifecycleLogic } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleLogic';
import type { ManagerMembershipLifecyclePlanCardProps } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle_plan_card.types';

/** @description Shows status, pricing and features for a plan, with create-contract edit/delete actions kept inside the Plans feature boundary. */
export default function ManagerMembershipLifecyclePlanCard({ plan }: ManagerMembershipLifecyclePlanCardProps) {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');
  const locale = useLocale();
  const { openRequestModal, openEditPlan, deletePlan, saving } = useManagerMembershipLifecycleLogic();
  const tier = MANAGER_MEMBERSHIP_LIFECYCLE_TIER_STYLES[plan.tier.toUpperCase()];
  const features = Array.isArray(plan.features)
    ? plan.features
    : (plan.features as unknown as string).split(',').map((feature) => feature.trim()).filter(Boolean);

  return (
    <article className={`relative overflow-hidden flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5 motion-safe:transition-shadow motion-safe:hover:-translate-y-1 hover:shadow-card ${plan.isActive ? 'border-primary' : 'border-border opacity-60'}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            {tier ? (
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tier.bg} ${tier.text}`}>{t(tier.labelKey)}</span>
            ) : (
              <span className="rounded-full bg-input px-2.5 py-0.5 text-xs font-semibold text-text-secondary">{plan.tier}</span>
            )}
            <span className="rounded-full bg-info-bg border border-info px-2 py-0.5 text-xs font-semibold text-info-text">{t('COPY_MASTER_PLAN_ADMIN')}</span>
            {plan.isActive ? (
              <span data-testid={`manager_plans-manager-plans-main-status-active-${plan.id}`} className="flex items-center gap-1 rounded-full bg-success-bg px-2 py-0.5 text-xs font-semibold text-success-text"><CheckCircle size={18} strokeWidth={2} aria-hidden="true" />{t('COPY_ACTIVE_1')}</span>
            ) : (
              <span data-testid={`manager_plans-manager-plans-main-status-inactive-${plan.id}`} className="flex items-center gap-1 rounded-full bg-danger-bg px-2 py-0.5 text-xs font-semibold text-danger-text"><XCircle size={18} strokeWidth={2} aria-hidden="true" />{t('COPY_INACTIVE_1')}</span>
            )}
          </div>
          <h3 className="break-words line-clamp-2 text-base font-bold text-text-primary">{plan.name}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => openEditPlan(plan)} disabled={saving} aria-label={t('CRUD_EDIT_PLAN_TITLE')} title={t('CRUD_EDIT_PLAN_TITLE')} data-testid={`manager_plans-managerplansplancard-button-edit-${plan.id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer">
            <Pencil size={18} strokeWidth={2} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => void deletePlan(plan)} disabled={saving} aria-label={t('CONFIRM_DELETE_PLAN_TITLE')} title={t('CONFIRM_DELETE_PLAN_TITLE')} data-testid={`manager_plans-managerplansplancard-button-delete-${plan.id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-danger-text hover:bg-danger-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer">
            <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </header>

      <ManagerMembershipLifecyclePlanPricing plan={plan} />

      {(plan.joiningFee !== undefined || plan.priceCustom !== undefined || plan.taxRate !== undefined || plan.ptSessionsIncluded !== undefined || plan.freezeAllowed !== undefined) && (
        <div className="flex flex-wrap gap-2 text-xs">
          {plan.joiningFee !== undefined && (
            <span className="rounded-md bg-secondary-subtle px-2.5 py-1 font-medium text-text-secondary">
              {t('COPY_ADMISSION_FEE_BADGE', { amount: ManagerMembershipLifecycleFormatCurrency(plan.joiningFee, ManagerEnvConfig.currencyCode, locale) })}
            </span>
          )}
          {plan.taxRate !== undefined && plan.taxRate > 0 && (
            <span className="rounded-md bg-warning-bg px-2.5 py-1 font-medium text-warning-text">
              {t('COPY_TAX_GST_BADGE', { rate: plan.taxRate })}
            </span>
          )}
          {plan.priceCustom !== undefined && (
            <span className="rounded-md bg-secondary-subtle px-2.5 py-1 font-medium text-text-secondary">
              {t('COPY_CUSTOM_PRICE_BADGE', { amount: ManagerMembershipLifecycleFormatCurrency(plan.priceCustom, ManagerEnvConfig.currencyCode, locale) })}
            </span>
          )}
          {plan.ptSessionsIncluded !== undefined && plan.ptSessionsIncluded > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-primary-subtle px-2.5 py-1 font-medium text-primary-text">
              <Dumbbell size={18} strokeWidth={2} aria-hidden="true" />
              {t('COPY_PT_SESSIONS_BADGE', { count: plan.ptSessionsIncluded })}
            </span>
          )}
          {plan.freezeAllowed !== undefined && (
            <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${plan.freezeAllowed ? 'bg-info-bg text-info-text' : 'bg-input text-text-secondary'}`}>
              {plan.freezeAllowed ? <Snowflake size={18} strokeWidth={2} aria-hidden="true" /> : <Ban size={18} strokeWidth={2} aria-hidden="true" />}
              {t(plan.freezeAllowed ? 'COPY_FREEZE_ALLOWED' : 'COPY_FREEZE_DISABLED')}
            </span>
          )}
        </div>
      )}

      <ManagerMembershipLifecyclePlanFeatures planId={plan.id} features={features} />

      <footer className="mt-auto border-t border-border pt-3">
        <button type="button" onClick={() => openRequestModal(plan)} data-testid="manager_plans-manager-plans-main-button-action" className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-primary py-2 text-xs font-semibold text-primary-text motion-safe:transition-colors hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
          <Send size={18} strokeWidth={2} aria-hidden="true" />{t('COPY_REQUEST_CHANGE')}
        </button>
      </footer>
    </article>
  );
}
