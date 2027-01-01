// RESPONSIBILITY: Component regression tests for AdminBillingSubscriptionInvoicesInvoices covering dynamic currency, anti-100x minor units, disabled PDF button, skeleton loader, and table z-index hygiene.
// DATA FLOW: Mocked hook data + real EN messages -> AdminSubscriptionsManagementInvoices -> DOM assertions.

import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { z } from 'zod';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/locales/admin_billing_subscription_invoices_en.json';
import AdminSubscriptionsManagementInvoices from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/invoices/AdminBillingSubscriptionInvoicesInvoices';
import { MOCK_INVOICES } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/mocks/fixtures/AdminBillingSubscriptionInvoicesMockFixtures';
import { invoiceSchema } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/schemas/AdminBillingSubscriptionInvoicesSchemas';
import type { Invoice } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';

const mockUseLogic = vi.fn();

vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_invoices/hooks/useAdminBillingSubscriptionInvoicesLogic', () => ({
  useAdminSubscriptionsLogic: () => mockUseLogic(),
}));

vi.mock('@/components/ui/CopyButton', () => ({
  CopyButton: ({ label }: { label: string }) => <button type="button" aria-label={`copy-${label}`}>copy</button>,
}));

function renderInvoices() {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <AdminSubscriptionsManagementInvoices />
    </NextIntlClientProvider>,
  );
}

describe('AdminBillingSubscriptionInvoicesInvoices regressions', () => {
  it('validates MOCK_INVOICES in minor units matching backend contract without fake data PDF URLs', () => {
    const parsed = z.array(invoiceSchema).parse(MOCK_INVOICES);
    expect(parsed.length).toBeGreaterThanOrEqual(8);
    expect(parsed[0]).toMatchObject({
      currency: 'INR',
      amount: 499900,
      amountMinor: '499900',
      pdfUrl: '',
      hasPdf: true,
    });
  });

  it('renders anti-100x INR, dynamic non-INR currency, neutral placeholder for missing currency, disabled PDF button, and clean z-index', () => {
    const rows: Invoice[] = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        invoiceNo: 'INV-INR-001',
        date: '2026-06-01T00:00:00.000Z',
        dueDate: '2026-06-07T00:00:00.000Z',
        currency: 'INR',
        amount: 499900,
        status: 'paid',
        planName: 'Growth',
        billingCycle: 'monthly',
        pdfUrl: '',
        hasPdf: true,
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        invoiceNo: 'INV-USD-002',
        date: '2026-06-01T00:00:00.000Z',
        dueDate: '2026-06-07T00:00:00.000Z',
        currency: 'USD',
        amount: 499900,
        status: 'pending',
        planName: 'Pro',
        billingCycle: 'annual',
        pdfUrl: '',
        hasPdf: false,
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        invoiceNo: 'INV-MISS-003',
        date: '2026-06-01T00:00:00.000Z',
        dueDate: '2026-06-07T00:00:00.000Z',
        amount: 499900,
        status: 'failed',
        planName: 'Starter',
        billingCycle: 'monthly',
        pdfUrl: '',
      },
    ];

    mockUseLogic.mockReturnValue({
      invoices: rows,
      currentInvoicePage: 1,
      setCurrentInvoicePage: vi.fn(),
      invoiceTotal: 3,
      invoiceTotalPages: 1,
      invoiceItemsPerPage: 10,
      invoicesStatus: 'success',
      retryInvoices: vi.fn(),
    });

    const { container } = renderInvoices();
    expect(screen.getByText('₹4,999.00')).toBeTruthy();
    expect(screen.getByText('$4,999.00')).toBeTruthy();
    expect(screen.getByText('—')).toBeTruthy();

    const downloadBtn = screen.getByTestId('admin_subscriptions-admin_subscriptions-invoices-click-map73-0-1') as HTMLButtonElement;
    expect(downloadBtn.disabled).toBe(true);

    const stickyCornerTh = container.querySelector('thead th.sticky');
    expect(stickyCornerTh?.className).toContain('z-10');
    expect(stickyCornerTh?.className).not.toContain('z-20');

    const stickyBodyTd = container.querySelector('tbody td.sticky');
    expect(stickyBodyTd?.className).not.toContain('z-10');
  });

  it('renders accessible skeleton rows while pending', () => {
    mockUseLogic.mockReturnValue({
      invoices: [],
      currentInvoicePage: 1,
      setCurrentInvoicePage: vi.fn(),
      invoiceTotal: 0,
      invoiceTotalPages: 1,
      invoiceItemsPerPage: 10,
      invoicesStatus: 'pending',
      retryInvoices: vi.fn(),
    });

    renderInvoices();
    const statusRegion = screen.getByTestId('subscriptions-management-subscriptions-management-invoices-status-region');
    expect(statusRegion.getAttribute('role')).toBe('status');
    expect(statusRegion.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Loading invoices…')).toBeTruthy();
    expect(statusRegion.querySelectorAll('.bg-skeleton-base').length).toBeGreaterThanOrEqual(6);
  });
});
