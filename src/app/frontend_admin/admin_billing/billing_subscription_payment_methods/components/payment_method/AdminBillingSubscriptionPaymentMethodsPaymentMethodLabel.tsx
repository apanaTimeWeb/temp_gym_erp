"use client";
// RESPONSIBILITY: Renders the human-readable masked label for one subscription payment method.
// DATA FLOW: feature data/state and user input → AdminSubscriptionsManagementPaymentMethodLabel → accessible UI/events routed to owning hooks (admin_finance/finance_subscription_payment_methods/components/payment_method/AdminSubscriptionsManagementPaymentMethodLabel.tsx)

import { useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';

import type { AdminSubscriptionsPaymentMethodLabelProps } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/types/AdminBillingSubscriptionPaymentMethodsPaymentMethodLabelPropsTypes';
import { maskAdminSubscriptionsUpiIdentifier } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsMaskPaymentIdentifier';


/**
 * AdminSubscriptionsManagementPaymentMethodLabel renders the admin subscriptions payment method label UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminSubscriptionsManagementPaymentMethodLabel: Renders the human-readable masked label for one subscription payment method.
 * @dependencies Consumes AdminSubscriptionsPaymentMethodLabelPropsTypes, displayValue, maskAdminSubscriptionsUpiIdentifier.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminSubscriptionsManagementPaymentMethodLabel({ paymentMethod }: AdminSubscriptionsPaymentMethodLabelProps) {
  const t = useTranslations();

  if (paymentMethod.type === 'upi') return <span className="text-sm font-semibold text-text-primary break-all" aria-label={t('subscriptions.AdminSubscriptionsPaymentMethodLabel.text_5871b8d86f')}>{maskAdminSubscriptionsUpiIdentifier(paymentMethod.upiId)}</span>;
  if (paymentMethod.type === 'netbanking') return <span className="text-sm font-semibold text-text-primary break-words">{displayValue(paymentMethod.bankName)} {t('subscriptions.AdminSubscriptionsPaymentMethodLabel.text_3f2b426323')}</span>;
  return (
    <span className="text-sm font-semibold text-text-primary flex flex-wrap items-baseline gap-x-2">
      <span>{displayValue(paymentMethod.brand)} •••• {displayValue(paymentMethod.last4)}</span>
      <span className="text-xs text-secondary">{t('subscriptions.AdminSubscriptionsPaymentMethodLabel.text_5871b8d86f')} {displayValue(paymentMethod.expiryMonth)}/{displayValue(paymentMethod.expiryYear)}</span>
    </span>
  );
}
