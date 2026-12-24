// RESPONSIBILITY: Autonomous PCI-safe RAG markdown formatter for fetchPaymentMethods (Rules 35, 117).
// FLOW: ResponseInterceptor (?format=rag) -> mapPaymentMethodsToRag() -> text/markdown.

import type { PaymentMethodWire } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';

/** Projects masked payment methods into compact markdown bullets (zero tokens or unmasked VPAs). */
export function mapPaymentMethodsToRag(methods: PaymentMethodWire[]): string {
  if (methods.length === 0) return '# Payment Methods\n\nNo saved payment methods found.';
  const lines = methods.map((m) => {
    const label =
      m.type === 'UPI'
        ? `UPI ${m.upiId ?? '••••'}`
        : m.type === 'NETBANKING'
          ? `NETBANKING ${m.bankName ?? 'Bank'}`
          : `${m.brand ?? 'Card'} •••• ${m.last4 ?? '----'}`;
    const exp =
      m.expiryMonth && m.expiryYear
        ? ` | Exp: ${String(m.expiryMonth).padStart(2, '0')}/${m.expiryYear}`
        : '';
    return `- **${label}** (${m.type})${exp} | Default: ${m.isDefault ? 'Yes' : 'No'}`;
  });
  return ['# Payment Methods', '', ...lines].join('\n');
}
