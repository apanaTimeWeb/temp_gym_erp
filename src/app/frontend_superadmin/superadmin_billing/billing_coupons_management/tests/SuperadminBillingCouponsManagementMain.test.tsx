import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import { couponsApi } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.api';
import SuperadminBillingCouponsManagementMain from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/components/coupons_management_main/SuperadminBillingCouponsManagementMain';
import SuperadminBillingCouponsManagementHarness from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/tests/harness/SuperadminBillingCouponsManagementHarness';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn() })),
  usePathname: vi.fn(() => '/frontend_superadmin/superadmin_billing/billing_coupons_management'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

vi.mock('@/hooks/useDateRangeSuffix', () => ({
  useDateRangeSuffix: vi.fn(() => ''),
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
  }),
}));

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.api', () => ({
  couponsApi: {
    fetchCoupons: vi.fn(),
    createCoupon: vi.fn(),
    updateCoupon: vi.fn(),
    deleteCoupon: vi.fn(),
    restoreCoupon: vi.fn(),
    updateCouponStatus: vi.fn(),
    fetchRedemptions: vi.fn(),
  },
}));

const SAMPLE_COUPON = {
  id: 'cpn-1',
  code: 'SAVE25',
  discountType: 'PERCENTAGE' as const,
  discountValue: 25,
  maxUses: 100,
  currentUses: 4,
  status: 'ACTIVE' as const,
  expiryDate: '2027-12-31',
  isDeleted: false,
  currency: 'INR',
};

function renderMain(locale: 'en' | 'hi' = 'en') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 }, mutations: { retry: false } },
  });
  return render(
    <SuperadminBillingCouponsManagementHarness queryClient={client} locale={locale}>
      <ConfirmProvider>
        <SuperadminBillingCouponsManagementMain />
      </ConfirmProvider>
    </SuperadminBillingCouponsManagementHarness>,
  );
}

describe('SuperadminBillingCouponsManagementMain behavioral flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(couponsApi.fetchRedemptions).mockResolvedValue({
      success: true,
      message: 'Redemptions loaded',
      data: [],
      requestId: 'req-red-1',
    });
  });

  it('renders route loading skeleton then coupons table and mobile cards on success', async () => {
    vi.mocked(couponsApi.fetchCoupons).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [SAMPLE_COUPON],
      requestId: 'req-1',
    });

    renderMain();
    expect(screen.getByTestId('superadmin_coupons-superadmin-coupons-main-page')).toBeInTheDocument();

    await waitFor(() => expect(screen.getByTestId('superadmin_coupons-superadmin-coupons-main-page-ready')).toBeInTheDocument());
    expect(screen.getAllByText('SAVE25').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId('superadmin_coupons-mobile-card-list')).toBeInTheDocument();
  });

  it('renders empty state when backend returns zero coupons', async () => {
    vi.mocked(couponsApi.fetchCoupons).mockResolvedValue({
      success: true,
      message: 'Empty',
      data: [],
      requestId: 'req-empty',
    });

    renderMain();
    await waitFor(() => expect(screen.getByTestId('superadmin_coupons-superadmin-coupons-main-page-ready')).toBeInTheDocument());
    expect(screen.getAllByText('No Coupons Yet').length).toBeGreaterThanOrEqual(1);
  });

  it('masks 5xx backend failure and recovers via retry button', async () => {
    vi.mocked(couponsApi.fetchCoupons)
      .mockResolvedValueOnce({
        success: false,
        message: 'SQL gateway crash',
        data: null,
        errorCode: 'BAD_GATEWAY',
        statusCode: StatusCodes.BAD_GATEWAY,
        requestId: '00000000-0000-4000-8000-000000000011',
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'Recovered',
        data: [SAMPLE_COUPON],
        requestId: '00000000-0000-4000-8000-000000000012',
      });

    renderMain();
    const alert = await screen.findByRole('alert');
    expect(alert).not.toHaveTextContent('SQL gateway crash');

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByTestId('superadmin_coupons-superadmin-coupons-main-page-ready')).toBeInTheDocument());
  });

  it('renders localized Hindi heading', async () => {
    vi.mocked(couponsApi.fetchCoupons).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [SAMPLE_COUPON],
      requestId: '00000000-0000-4000-8000-000000000013',
    });

    renderMain('hi');
    await waitFor(() => expect(screen.getByTestId('superadmin_coupons-superadmin-coupons-main-page-ready')).toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'प्रचार कूपन' })).toBeInTheDocument();
  });

  it('opens create coupon dialog and opens redemption history drawer', async () => {
    vi.mocked(couponsApi.fetchCoupons).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [SAMPLE_COUPON],
      requestId: 'req-1',
    });

    renderMain();
    await waitFor(() => expect(screen.getByTestId('superadmin_coupons-superadmin-coupons-main-page-ready')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Create Coupon' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const historyButtons = screen.getAllByRole('button', { name: 'View History' });
    fireEvent.click(historyButtons[0]);
    await waitFor(() => expect(screen.getByTestId('superadmin_coupons-redemption-drawer-dialog')).toBeInTheDocument());
  });
});
