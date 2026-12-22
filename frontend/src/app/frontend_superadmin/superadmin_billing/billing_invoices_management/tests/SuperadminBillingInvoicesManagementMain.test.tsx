import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import { invoicesApi } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api';
import SuperadminBillingInvoicesManagementMain from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_main/SuperadminBillingInvoicesManagementMain';
import { createSuperadminBillingInvoicesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';
import SuperadminBillingInvoicesManagementHarness from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/tests/harness/SuperadminBillingInvoicesManagementHarness';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn() })),
  usePathname: vi.fn(() => '/frontend_superadmin/superadmin_billing/billing_invoices_management'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
  }),
}));

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api', () => ({
  invoicesApi: {
    fetchInvoices: vi.fn(),
    fetchTenants: vi.fn(),
    createManualPayment: vi.fn(),
    fetchInvoiceDownloadUrl: vi.fn(),
    exportInvoiceReport: vi.fn(),
    resendInvoiceEmail: vi.fn(),
  },
}));

const SAMPLE_INVOICE = {
  id: 'inv-101',
  tenantId: 'gym-1',
  tenantName: 'Apex Barbell',
  amount: 499900,
  currency: 'INR',
  status: 'PAID' as const,
  issuedAt: '2026-10-01T00:00:00.000Z',
  dueDate: '2026-10-15T00:00:00.000Z',
  invoiceType: 'RECURRING' as const,
  planName: 'Pro',
  taxId: '29ABCDE1234F1Z5',
};

function renderMain(locale: 'en' | 'hi' = 'en') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 }, mutations: { retry: false } },
  });
  return render(
    <SuperadminBillingInvoicesManagementHarness queryClient={client} locale={locale}>
      <ConfirmProvider>
        <SuperadminBillingInvoicesManagementMain />
      </ConfirmProvider>
    </SuperadminBillingInvoicesManagementHarness>,
  );
}

describe('SuperadminBillingInvoicesManagementMain behavioral flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(invoicesApi.fetchTenants).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [{ id: 'gym-1', name: 'Apex Barbell', plan: 'Pro' }],
      requestId: 'req-ten-1',
    });
  });

  it('renders loading skeleton then invoices table and mobile cards on success', async () => {
    vi.mocked(invoicesApi.fetchInvoices).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [SAMPLE_INVOICE],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-inv-1',
    });

    renderMain();
    expect(screen.getByTestId('superadmin_billing_invoices-superadmin-invoices-main-page')).toBeInTheDocument();

    await waitFor(() => expect(screen.getByTestId('superadmin_billing_invoices-superadmin-invoices-main-page-ready')).toBeInTheDocument());
    expect(screen.getAllByText('inv-101').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId('superadmin_billing_invoices-mobile-card-list')).toBeInTheDocument();
  });

  it('renders empty state when invoice list is empty', async () => {
    vi.mocked(invoicesApi.fetchInvoices).mockResolvedValue({
      success: true,
      message: 'Empty',
      data: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-inv-empty',
    });

    renderMain();
    await waitFor(() => expect(screen.getByTestId('superadmin_billing_invoices-superadmin-invoices-main-page-ready')).toBeInTheDocument());
    expect(screen.getAllByText('No Invoices Yet').length).toBeGreaterThanOrEqual(1);
  });

  it('surfaces backend error message and recovers cleanly on retry', async () => {
    vi.mocked(invoicesApi.fetchInvoices)
      .mockRejectedValueOnce(createSuperadminBillingInvoicesManagementFormApiError({ message: 'Billing service rate limited', statusCode: 429 }))
      .mockResolvedValueOnce({
        success: true,
        message: 'Recovered',
        data: [SAMPLE_INVOICE],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        requestId: 'req-inv-2',
      });

    renderMain();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Billing service rate limited');

    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    await waitFor(() => expect(screen.getByTestId('superadmin_billing_invoices-superadmin-invoices-main-page-ready')).toBeInTheDocument());
  });

  it('switches to aging report tab and opens manual payment dialog', async () => {
    vi.mocked(invoicesApi.fetchInvoices).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [SAMPLE_INVOICE],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-inv-3',
    });

    renderMain();
    await waitFor(() => expect(screen.getByTestId('superadmin_billing_invoices-superadmin-invoices-main-page-ready')).toBeInTheDocument());

    fireEvent.click(screen.getByTestId('superadmin_billing_invoices-superadmin-invoices-main-invoices-main-aging-report'));
    expect(screen.getByText('Accounts Receivable Aging')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('superadmin_billing_invoices-superadmin-invoices-header-header-log-manual-payment'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('superadmin_billing_invoices-superadmin-invoices-log-payment-modal-log-payment-modal-cancel'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('renders localized Hindi heading and tab labels', async () => {
    vi.mocked(invoicesApi.fetchInvoices).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [SAMPLE_INVOICE],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: '00000000-0000-4000-8000-000000000014',
    });

    renderMain('hi');
    await waitFor(() => expect(screen.getByTestId('superadmin_billing_invoices-superadmin-invoices-main-page-ready')).toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'SaaS राजस्व और चालान' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'बकाया अवधि रिपोर्ट' })).toBeInTheDocument();
  });
});
