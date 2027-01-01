import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { toast } from '@/lib/toast';
import { describe, expect, it, vi } from 'vitest';

import { invoicesApi } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api';
import { useSuperadminBillingInvoicesManagementManualPayment } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementManualPayment';
import { createSuperadminBillingInvoicesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';

import type { ApiSuccess } from '@/lib/api';
import type { SaaSInvoice } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management.types';

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api', () => ({ invoicesApi: { createManualPayment: vi.fn() } }));
vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({ useConfirm: () => ({ confirm: vi.fn().mockResolvedValue(true) }) }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
  }),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const sampleInvoice: SaaSInvoice = {
  id: 'INV-1',
  tenantId: 'GYM-1',
  tenantName: 'Alpha Gym',
  amount: 5000,
  currency: 'INR',
  status: 'PAID',
  issuedAt: '2026-10-01T00:00:00.000Z',
  dueDate: '2026-10-07T00:00:00.000Z',
  invoiceType: 'MANUAL',
  planName: 'PRO',
};

describe('useSuperadminBillingInvoicesManagementManualPayment', () => {
  it('records the manual payment through the feature API and invalidates scoped invoices', async () => {
    const okPayment: ApiSuccess<SaaSInvoice> = {
      success: true,
      message: 'Recorded',
      data: sampleInvoice,
      requestId: '00000000-0000-4000-8000-000000000004',
    };
    vi.mocked(invoicesApi.createManualPayment).mockResolvedValue(okPayment);
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: React.ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminBillingInvoicesManagementManualPayment(), { wrapper });
    await act(async () => { await result.current.handleLogManualPayment('GYM-1', 5000, 'PRO'); });
    expect(invoicesApi.createManualPayment).toHaveBeenCalledWith(expect.objectContaining({ gymId: 'GYM-1', amount: 5000, planName: 'PRO' }), expect.any(String));
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['superadmin_billing_invoices', { tenantId: 'tenant-1', userId: 'sa-1' }],
    });
  });

  it('uses localized fallback copy for unexpected runtime errors', async () => {
    vi.mocked(invoicesApi.createManualPayment).mockRejectedValue(new Error('raw internal transport stack'));
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminBillingInvoicesManagementManualPayment(), { wrapper });
    await act(async () => { await expect(result.current.handleLogManualPayment('GYM-1', 5000, 'PRO')).rejects.toThrow('raw internal transport stack'); });
    expect(toast.error).toHaveBeenCalledWith('ui.manual_payment_failed_retry', { id: 'superadmin-invoices-manual-payment-error' });
    expect(toast.error).not.toHaveBeenCalledWith(expect.stringContaining('raw internal transport stack'), expect.anything());
  });

  it('masks 5xx backend error messages in toast feedback', async () => {
    vi.mocked(invoicesApi.createManualPayment).mockRejectedValueOnce(
      createSuperadminBillingInvoicesManagementFormApiError({ message: 'SQL failure at invoices.ts:12', statusCode: StatusCodes.INTERNAL_SERVER_ERROR }),
    );
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminBillingInvoicesManagementManualPayment(), { wrapper });
    await act(async () => { await expect(result.current.handleLogManualPayment('GYM-1', 5000, 'PRO')).rejects.toThrow(); });
    expect(toast.error).toHaveBeenCalledWith('ui.manual_payment_failed_retry', { id: 'superadmin-invoices-manual-payment-error' });
  });
});
