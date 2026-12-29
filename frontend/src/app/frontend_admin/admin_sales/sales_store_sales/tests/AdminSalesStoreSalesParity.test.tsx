// RESPONSIBILITY: Regression tests for Unit 42 fail-closed currency formatting, masked-phone guard, and BE shape parity.
// DATA FLOW: Rendered store summary & expanded order (USD / missing currency / masked phone) -> assertions.

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminSalesStoreSalesStoreSales from '@/app/frontend_admin/admin_sales/sales_store_sales/components/store_sales/AdminSalesStoreSalesStoreSales';
import {
  storeOrdersResponseSchema,
  storeOrdersSummaryResponseSchema,
} from '@/app/frontend_admin/admin_sales/sales_store_sales/schemas/AdminSalesStoreSalesSchemas';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_store_sales/hooks/useAdminSalesStoreSalesLogic';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${JSON.stringify(values)}` : key,
  useLocale: () => 'en-US',
}));

vi.mock('@/app/frontend_admin/admin_sales/sales_store_sales/hooks/useAdminSalesStoreSalesLogic', () => ({
  useAdminSalesLogic: vi.fn(),
}));

describe('sales_store_sales fail-closed currency, PII mask guard & BE parity', () => {
  it('renders USD currency correctly and hides dial/WhatsApp links for masked phones', () => {
    vi.mocked(useAdminSalesLogic).mockReturnValue({
      isCustomRangeBlocked: false,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      search: '',
      setSearch: vi.fn(),
      currentPage: 1,
      setCurrentPage: vi.fn(),
      storeOrders: [
        {
          id: '11111111-1111-4111-8111-111111111101',
          orderNumber: 'ORD-1001',
          total: 2500,
          totalMinor: '2500',
          currencyCode: 'USD',
          method: 'CARD',
          methodAvailable: true,
          status: 'PAID',
          customerPhone: '••••••3210',
          createdAt: '2026-12-10T06:00:00.000Z',
          items: [{ id: '11111111-1111-4111-8111-111111111102', qty: 1, price: 2500, product: { name: 'Whey Tub' } }],
        },
      ],
      storeOrdersTotal: 1,
      storeStatus: 'success',
      storeError: '',
      retryStoreOrders: vi.fn(),
      storeSummary: {
        currencyCode: 'USD',
        totalProducts: 2,
        totalOrders: 1,
        totalRevenue: 2500,
        totalRevenueMinor: '2500',
        lowStockProducts: [],
      },
      storeSummaryStatus: 'success',
      storeSummaryError: '',
      retryStoreSummary: vi.fn(),
    });

    render(<AdminSalesStoreSalesStoreSales />);
    expect(screen.getAllByText('$25.00').length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByTestId('admin_sales-admin_sales-store-sales-click-2-map79-0-1'));
    expect(screen.queryByRole('link', { name: 'sales_store_sales.whatsappCustomer' })).not.toBeInTheDocument();
  });

  it('fails closed to em-dash when currencyCode is missing instead of inventing INR', () => {
    vi.mocked(useAdminSalesLogic).mockReturnValue({
      isCustomRangeBlocked: false,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      search: '',
      setSearch: vi.fn(),
      currentPage: 1,
      setCurrentPage: vi.fn(),
      storeOrders: [],
      storeOrdersTotal: 0,
      storeStatus: 'success',
      storeError: '',
      retryStoreOrders: vi.fn(),
      storeSummary: {
        totalProducts: 1,
        totalOrders: 1,
        totalRevenue: 2500,
        lowStockProducts: [],
      },
      storeSummaryStatus: 'success',
      storeSummaryError: '',
      retryStoreSummary: vi.fn(),
    });

    render(<AdminSalesStoreSalesStoreSales />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('validates live BE store-orders and store-summary responses', () => {
    expect(
      storeOrdersResponseSchema.parse({
        orders: [
          {
            id: '11111111-1111-4111-8111-111111111101',
            orderNumber: 'ORD-1001',
            total: 299800,
            totalMinor: '299800',
            currencyCode: 'INR',
            method: 'UPI',
            methodAvailable: true,
            status: 'PAID',
            customerPhone: '••••••3210',
            createdAt: '2026-12-10T06:00:00.000Z',
            items: [{ id: '11111111-1111-4111-8111-111111111102', qty: 2, price: 149900, priceMinor: '149900', lineTotalMinor: '299800', product: { name: 'Whey Isolate' } }],
          },
        ],
        total: 1,
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      }).total,
    ).toBe(1);
    expect(
      storeOrdersSummaryResponseSchema.parse({
        summary: {
          currencyCode: 'INR',
          totalProducts: 2,
          totalOrders: 1,
          totalRevenue: 299800,
          totalRevenueMinor: '299800',
          lowStockProducts: [],
        },
      }).summary.totalOrders,
    ).toBe(1);
  });
});
