// RESPONSIBILITY: Component regression tests for AdminBillingSubscriptionPaymentMethodsPaymentMethod covering skeleton loader, CARD/UPI/NETBANKING display, default guard, and safe error redaction.
// DATA FLOW: Mocked hook data + real EN messages -> AdminSubscriptionsManagementPaymentMethod -> DOM assertions.

import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { z } from 'zod';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/locales/admin_billing_subscription_payment_methods_en.json';
import AdminSubscriptionsManagementPaymentMethod from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/payment_method/AdminBillingSubscriptionPaymentMethodsPaymentMethod';
import { paymentMethodSchema } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/schemas/AdminBillingSubscriptionPaymentMethodsSchemas';
import { AdminSubscriptionsManagementApiResponseError } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsApiResponse';
import { maskAdminSubscriptionsUpiIdentifier } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsMaskPaymentIdentifier';

const mockUseLogic = vi.fn();

vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsLogic', () => ({
  useAdminSubscriptionsLogic: () => mockUseLogic(),
}));

function renderView() {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <AdminSubscriptionsManagementPaymentMethod />
    </NextIntlClientProvider>,
  );
}

describe('AdminBillingSubscriptionPaymentMethodsPaymentMethod regressions', () => {
  it('parses uppercase backend PaymentMethodWire enum values and preserves masked UPI idempotently', () => {
    const parsed = z.array(paymentMethodSchema).parse([
      { id: '94000000-0000-4000-8000-000000000001', type: 'CARD', brand: 'Visa', last4: '4242', expiryMonth: 12, expiryYear: 2028, isDefault: true },
      { id: '94000000-0000-4000-8000-000000000002', type: 'UPI', upiId: 'gy••••••@okaxis', isDefault: false },
      { id: '94000000-0000-4000-8000-000000000003', type: 'NETBANKING', bankName: 'HDFC', isDefault: false },
    ]);
    expect(parsed.map((p) => p.type)).toEqual(['card', 'upi', 'netbanking']);
    expect(maskAdminSubscriptionsUpiIdentifier('gy••••••@okaxis')).toBe('gy••••••@okaxis');
  });

  it('renders accessible skeleton rows while pending', () => {
    mockUseLogic.mockReturnValue({
      paymentMethods: [],
      paymentMethodsStatus: 'pending',
      paymentMethodsError: null,
      retryPaymentMethods: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
      handleRemovePaymentMethod: vi.fn(),
      settingDefaultPaymentMethod: false,
      removingPaymentMethod: false,
    });
    renderView();
    const region = screen.getByTestId('subscriptions-management-subscriptions-management-payment-method-status-region');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Loading payment methods…')).toBeTruthy();
    expect(region.querySelectorAll('.bg-skeleton-base').length).toBeGreaterThanOrEqual(6);
  });

  it('disables remove on active default and hides raw SQL/5xx error messages', () => {
    mockUseLogic.mockReturnValue({
      paymentMethods: [
        { id: '94000000-0000-4000-8000-000000000001', type: 'card', brand: 'Visa', last4: '4242', expiryMonth: 12, expiryYear: 2028, isDefault: true },
        { id: '94000000-0000-4000-8000-000000000002', type: 'upi', upiId: 'gy••••••@okaxis', isDefault: false },
      ],
      paymentMethodsStatus: 'success',
      paymentMethodsError: null,
      retryPaymentMethods: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
      handleRemovePaymentMethod: vi.fn(),
      settingDefaultPaymentMethod: false,
      removingPaymentMethod: false,
    });
    const { unmount } = renderView();
    const rmDefault = screen.getByTestId('admin_subscriptions-admin_subscriptions-payment-method-click-2-map34-0-2') as HTMLButtonElement;
    const rmNonDefault = screen.getByTestId('admin_subscriptions-admin_subscriptions-payment-method-click-2-map34-1-2') as HTMLButtonElement;
    expect(rmDefault.disabled).toBe(true);
    expect(rmNonDefault.disabled).toBe(false);
    expect(screen.queryByTestId('admin_subscriptions-admin_subscriptions-payment-method-click-map34-0-1')).toBeNull();
    expect(screen.getByTestId('admin_subscriptions-admin_subscriptions-payment-method-click-map34-1-1')).toBeTruthy();
    unmount();

    mockUseLogic.mockReturnValue({
      paymentMethods: [],
      paymentMethodsStatus: 'error',
      paymentMethodsError: new AdminSubscriptionsManagementApiResponseError('SELECT * FROM secret_table', 500, 'ERR_INTERNAL', 'req-1', 'INTERNAL_SERVER_ERROR'),
      retryPaymentMethods: vi.fn(),
      setDefaultPaymentMethod: vi.fn(),
      handleRemovePaymentMethod: vi.fn(),
      settingDefaultPaymentMethod: false,
      removingPaymentMethod: false,
    });
    renderView();
    expect(screen.getByText('Payment methods could not be loaded.')).toBeTruthy();
    expect(screen.queryByText(/secret_table/i)).toBeNull();
  });
});
