import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { toast } from '@/lib/toast';
import { describe, expect, it, vi } from 'vitest';

import { invoicesApi } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api';
import { useSuperadminBillingInvoicesManagementInvoiceActions } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementInvoiceActions';

import type { ApiSuccess } from '@/lib/api';
import type { ReactNode } from 'react';

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api', () => ({ invoicesApi: { exportInvoiceReport: vi.fn(), fetchInvoiceDownloadUrl: vi.fn(), resendInvoiceEmail: vi.fn() } }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
  }),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe('useSuperadminBillingInvoicesManagementInvoiceActions', () => {
  it('exports a report only after the feature API returns a download URL', async () => {
    const okExport: ApiSuccess<{ downloadUrl: string }> = {
      success: true,
      message: 'Ready',
      data: { downloadUrl: 'https://example.test/export.csv' },
      requestId: '00000000-0000-4000-8000-000000000003',
    };
    vi.mocked(invoicesApi.exportInvoiceReport).mockResolvedValue(okExport);
    const windowOpen = vi.fn();
    Object.defineProperty(globalThis, 'window', { value: { open: windowOpen, location: { origin: 'http://localhost' } }, configurable: true });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingInvoicesManagementInvoiceActions(), { wrapper });
    await result.current.exportInvoices({ period: 'current' });
    expect(invoicesApi.exportInvoiceReport).toHaveBeenCalledWith({ period: 'current' });
    expect(windowOpen).toHaveBeenCalledWith('https://example.test/export.csv', '_blank', 'noopener,noreferrer');
  });

  it('uses localized fallback copy for unexpected export errors', async () => {
    vi.mocked(invoicesApi.exportInvoiceReport).mockRejectedValue(new Error('raw internal transport detail'));
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingInvoicesManagementInvoiceActions(), { wrapper });
    await result.current.exportInvoices();
    expect(toast.error).toHaveBeenCalledWith('ui.invoice_export_error_retry_7c4e1b8d', { id: 'invoice-export' });
    expect(toast.error).not.toHaveBeenCalledWith(expect.stringContaining('raw internal transport detail'), expect.anything());
  });
});
