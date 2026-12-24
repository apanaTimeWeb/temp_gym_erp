"use client";
// RESPONSIBILITY: Strict 1:1 business logic hook for billing_subscription_payment_methods (FCR-036 — 3 owned endpoints).
// DATA FLOW: useAdminSubscriptionsQueries + useAdminSubscriptionsMutations -> PaymentMethod UI.

import { useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useAdminSubscriptionsQueries } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsQueries';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsConfirm';
import { useAdminSubscriptionsMutations } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsMutations';

export function useAdminSubscriptionsLogic() {
  const t = useTranslations();
  const { confirm } = useAdminNavigationLayoutConfirm();
  const {
    paymentMethods, status, isPending,
    paymentMethodsStatus, paymentMethodsError, retryPaymentMethods,
  } = useAdminSubscriptionsQueries();
  const { setDefaultPMMutation, removePMMutation, getIntentKey, clearIntentKey } = useAdminSubscriptionsMutations();
  const pendingIntentRef = useRef<string | null>(null);

  const runConfirmed = useCallback(async (
    intentId: string,
    options: Parameters<typeof confirm>[0],
    mutate: (idempotencyKey: string) => Promise<unknown>,
  ) => {
    if (pendingIntentRef.current !== null) return;
    pendingIntentRef.current = intentId;
    try {
      const confirmed = await confirm(options);
      if (!confirmed) { clearIntentKey(intentId); return; }
      const idempotencyKey = getIntentKey(intentId);
      await mutate(idempotencyKey);
    } catch {
      // Mutation onError owns user feedback; preserve intent key for safe idempotent retry.
    } finally {
      pendingIntentRef.current = null;
    }
  }, [clearIntentKey, confirm, getIntentKey]);

  const handleRemovePaymentMethod = (id: string) => {
    if (paymentMethods.some((method) => method.id === id && method.isDefault)) return Promise.resolve();
    return runConfirmed(
      `remove-payment-method:${id}`,
      {
        title: t('subscriptions.AdminSubscriptionsConfirm.removeTitle'),
        message: t('subscriptions.AdminSubscriptionsConfirm.removeMessage'),
        confirmText: t('subscriptions.AdminSubscriptionsConfirm.removeConfirm'),
        type: 'danger',
        requireTyping: true,
        confirmationPhrase: 'REMOVE',
      },
      (idempotencyKey) => removePMMutation.mutateAsync({ id, idempotencyKey }),
    );
  };

  const handleSetDefaultPaymentMethod = (id: string) => {
    if (paymentMethods.some((method) => method.id === id && method.isDefault)) return Promise.resolve();
    return runConfirmed(
      `set-default-payment-method:${id}`,
      {
        title: t('subscriptions.AdminSubscriptionsConfirm.setDefaultTitle'),
        message: t('subscriptions.AdminSubscriptionsConfirm.setDefaultMessage'),
        confirmText: t('subscriptions.AdminSubscriptionsConfirm.setDefaultConfirm'),
        type: 'warning',
      },
      (idempotencyKey) => setDefaultPMMutation.mutateAsync({ id, idempotencyKey }),
    );
  };

  return {
    paymentMethods,
    status,
    isPending,
    paymentMethodsStatus,
    paymentMethodsError,
    retryPaymentMethods,
    setDefaultPaymentMethod: handleSetDefaultPaymentMethod,
    settingDefaultPaymentMethod: setDefaultPMMutation.isPending,
    handleRemovePaymentMethod,
    removingPaymentMethod: removePMMutation.isPending,
  };
}
