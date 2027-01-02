"use client";
// RESPONSIBILITY: Payment method management — list, set default, remove.
// DATA FLOW: feature data/state and user input → AdminSubscriptionsManagementPaymentMethod → accessible UI/events routed to owning hooks (admin_finance/finance_subscription_payment_methods/components/payment_method/AdminSubscriptionsManagementPaymentMethod.tsx)

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { CreditCard, Plus, Star, Trash2, CheckCircle } from 'lucide-react';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsLogic';
import AdminBillingSubscriptionPaymentMethodsAddModal from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/payment_method/AdminBillingSubscriptionPaymentMethodsAddModal';
import AdminSubscriptionsPaymentMethodIcon from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/payment_method/AdminBillingSubscriptionPaymentMethodsPaymentMethodIcon';
import AdminSubscriptionsPaymentMethodLabel from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/payment_method/AdminBillingSubscriptionPaymentMethodsPaymentMethodLabel';
import { extractSafePaymentMethodErrorMessage } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsSafeError';

/**
 * AdminSubscriptionsManagementPaymentMethod renders the admin subscriptions payment method UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminSubscriptionsManagementPaymentMethod: Payment method management — list, set default, remove.
 * @dependencies Consumes useAdminSubscriptionsLogic, AdminSubscriptionsPaymentMethodIcon, AdminSubscriptionsPaymentMethodLabel.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminSubscriptionsManagementPaymentMethod() {
  const t = useTranslations();

  const { paymentMethods, setDefaultPaymentMethod, handleRemovePaymentMethod, paymentMethodsStatus, paymentMethodsError, retryPaymentMethods, settingDefaultPaymentMethod, removingPaymentMethod } = useAdminSubscriptionsLogic();
  const [showAddModal, setShowAddModal] = useState(false);
  const safeQueryError = extractSafePaymentMethodErrorMessage(paymentMethodsError, '');

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="flex items-center justify-between gap-3 p-4 border-b border-border">
        <div className="flex items-center gap-2 min-w-0">
          <CreditCard size={18} className="text-primary-text shrink-0" aria-hidden="true" strokeWidth={2} />
          <h2 className="font-semibold text-text-primary text-sm truncate">{t('subscriptions.admin_subscriptions_payment_method.text_ad68e79c90')}</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          data-testid="admin_subscriptions-add-payment-method-btn"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          {t('admin_billing_subscription_payment_methods.addModal.trigger')}
        </button>
      </div>
      <div className="divide-y divide-border">
        {paymentMethodsStatus === 'pending' ? (
          <div
            className="divide-y divide-border"
            role="status"
            aria-live="polite"
            aria-busy="true"
            data-testid="subscriptions-management-subscriptions-management-payment-method-status-region"
          >
            <span className="sr-only">{t('subscriptions.AdminSubscriptionsError.loadingPaymentMethods')}</span>
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-3 p-4 motion-safe:animate-pulse" aria-hidden="true">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-skeleton-base shrink-0" />
                  <div className="space-y-2 flex-1 max-w-xs">
                    <div className="h-4 rounded bg-skeleton-base" />
                    <div className="h-3 w-24 rounded bg-skeleton-base" />
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="h-11 w-24 rounded-lg bg-skeleton-base" />
                  <div className="h-11 w-11 rounded-lg bg-skeleton-base" />
                </div>
              </div>
            ))}
          </div>
        ) : paymentMethodsStatus === 'error' ? (
          <div className="p-8 text-center" role="alert">
            <p className="text-danger-text text-sm font-medium">{t('subscriptions.AdminSubscriptionsError.paymentMethodsLoadFailed')}</p>
            {safeQueryError ? <p className="mt-1 text-xs text-secondary">{safeQueryError}</p> : null}
            <button type="button" onClick={() => void retryPaymentMethods()} className="mt-3 min-h-11 min-w-11 rounded-lg border border-border px-4 text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="subscriptions-management-subscriptions-management-payment-method-retry-payment-methods">{t('subscriptions.AdminSubscriptionsError.retry')}</button>
          </div>
        ) : paymentMethods.length === 0 ? (
          <div className="p-8 text-center text-sm text-secondary"><CreditCard size={24} aria-hidden="true" className="mx-auto mb-2" />{t('subscriptions.admin_subscriptions_payment_method.text_95331a092c')}</div>
        ) : paymentMethods.map((pm, __testIdIndex34) => (
          <div key={pm.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-input border border-border flex items-center justify-center shrink-0">
                <AdminSubscriptionsPaymentMethodIcon type={pm.type} />
              </div>
              <div className="min-w-0">
                <AdminSubscriptionsPaymentMethodLabel paymentMethod={pm} />
                {pm.isDefault && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <CheckCircle size={18} className="text-success-text shrink-0" aria-hidden="true" strokeWidth={2} />
                    <span className="text-xs text-success-text font-medium">{t('subscriptions.admin_subscriptions_payment_method.text_808d7dca8a')}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto shrink-0">
              {!pm.isDefault && (
                <button type="button"
                  onClick={() => void setDefaultPaymentMethod(pm.id)}
                  disabled={settingDefaultPaymentMethod || removingPaymentMethod}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-secondary border border-border rounded-lg hover:text-primary-text hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                 data-testid={`admin_subscriptions-admin_subscriptions-payment-method-click-map34-${__testIdIndex34}-1`}>
                  <Star size={18} aria-hidden="true" strokeWidth={2} /> {t('subscriptions.admin_subscriptions_payment_method.text_6eaa24bb52')}</button>
              )}
              <button type="button"
                onClick={() => void handleRemovePaymentMethod(pm.id)}
                disabled={pm.isDefault || settingDefaultPaymentMethod || removingPaymentMethod}
                title={pm.isDefault ? t('subscriptions.AdminSubscriptionsError.defaultMethodCannotRemove') : t('subscriptions.admin_subscriptions_payment_method.text_02c31ab7b6')}
                className="min-h-11 min-w-11 p-2 inline-flex items-center justify-center rounded-lg text-secondary hover:text-danger-text hover:bg-danger-bg motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label={pm.isDefault ? t('subscriptions.AdminSubscriptionsError.defaultMethodCannotRemove') : t('subscriptions.admin_subscriptions_payment_method.text_02c31ab7b6')}
               data-testid={`admin_subscriptions-admin_subscriptions-payment-method-click-2-map34-${__testIdIndex34}-2`}>
                <Trash2 size={18} aria-hidden="true" strokeWidth={2} />
              </button>
            </div>
          </div>
        ))}
      </div>
      {showAddModal && (
        <AdminBillingSubscriptionPaymentMethodsAddModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} />
      )}
    </div>
  );
}
