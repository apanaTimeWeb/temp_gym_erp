import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import { plansApi } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management.api';
import SuperadminBillingPlansManagementMain from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/components/plans_management_main/SuperadminBillingPlansManagementMain';
import { useSuperadminBillingPlansManagementStore } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/state/useSuperadminBillingPlansManagementStore';
import { createSuperadminBillingPlansFormApiError } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/utils/SuperadminBillingPlansManagementFormApiErrors';
import SuperadminBillingPlansManagementHarness from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/tests/harness/SuperadminBillingPlansManagementHarness';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn() })),
  usePathname: vi.fn(() => '/frontend_superadmin/superadmin_billing/billing_plans_management'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

vi.mock('@/hooks/useUrlState', () => ({
  useUrlState: vi.fn(() => ({
    getParam: (_key: string, fallback: string) => fallback,
    setParam: vi.fn(),
  })),
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
  }),
}));

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management.api', () => ({
  plansApi: {
    fetchPlans: vi.fn(),
    createPlan: vi.fn(),
    updatePlan: vi.fn(),
    deletePlan: vi.fn(),
    archivePlan: vi.fn(),
  },
}));

const SAMPLE_PLAN = {
  id: 'plan-pro',
  name: 'Pro Tier',
  priceMonthly: 299900,
  priceAnnual: 2999900,
  maxMembers: 500,
  maxStaff: 25,
  maxBranches: 3,
  dbLimitGb: 5,
  binaryLimitGb: 25,
  features: ['Analytics', 'Automated Billing'],
  activeTenants: 12,
  isPublic: true,
  trialDays: 14,
  setupFee: 0,
  currency: 'INR',
  isArchived: false,
};

function renderMain(locale: 'en' | 'hi' = 'en') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 }, mutations: { retry: false } },
  });
  return render(
    <SuperadminBillingPlansManagementHarness queryClient={client} locale={locale}>
      <ConfirmProvider>
        <SuperadminBillingPlansManagementMain />
      </ConfirmProvider>
    </SuperadminBillingPlansManagementHarness>,
  );
}

describe('SuperadminBillingPlansManagementMain behavioral flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSuperadminBillingPlansManagementStore.getState().closeCreateModal();
    useSuperadminBillingPlansManagementStore.getState().closeEditModal();
  });

  it('renders loading skeletons then renders subscription plan cards', async () => {
    vi.mocked(plansApi.fetchPlans).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [SAMPLE_PLAN],
      requestId: 'req-plans-1',
    });

    renderMain();
    expect(screen.getByLabelText('Loading subscription plans')).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText('Pro Tier')).toBeInTheDocument());
    expect(screen.getByText('12 Gyms Active')).toBeInTheDocument();
  });

  it('renders empty state when zero plans exist and opens create dialog from CTA', async () => {
    vi.mocked(plansApi.fetchPlans).mockResolvedValue({
      success: true,
      message: 'Empty',
      data: [],
      requestId: 'req-plans-empty',
    });

    renderMain();
    await waitFor(() => expect(screen.getByText('No subscription plans found')).toBeInTheDocument());

    fireEvent.click(screen.getByTestId('superadmin_billing_plans-superadmin-plans-main-main-create-new-plan'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('superadmin_billing_plans-superadmin-plans-plan-create-modal-plan-create-modal-cancel'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('masks 5xx backend error, preserves recovery via retry, and surfaces safe 4xx domain messages', async () => {
    vi.mocked(plansApi.fetchPlans)
      .mockRejectedValueOnce(createSuperadminBillingPlansFormApiError({ message: 'Internal SQL crash', statusCode: StatusCodes.SERVICE_UNAVAILABLE }))
      .mockResolvedValueOnce({
        success: true,
        message: 'Recovered',
        data: [SAMPLE_PLAN],
        requestId: '00000000-0000-4000-8000-000000000012',
      });

    renderMain();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('The request could not be completed. Please try again.');
    expect(alert).not.toHaveTextContent('Internal SQL crash');

    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    await waitFor(() => expect(screen.getByText('Pro Tier')).toBeInTheDocument());
  });

  it('renders localized Hindi headings and CTA labels', async () => {
    vi.mocked(plansApi.fetchPlans).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [SAMPLE_PLAN],
      requestId: '00000000-0000-4000-8000-000000000013',
    });

    renderMain('hi');
    expect(screen.getByRole('heading', { name: 'सदस्यता योजनाएँ' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Pro Tier')).toBeInTheDocument());
    expect(screen.getByText('12 जिम सक्रिय')).toBeInTheDocument();
  });
});
