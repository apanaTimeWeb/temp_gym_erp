// RESPONSIBILITY: Verifies section-level error isolation and retry recovery for sales_memberships.
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSalesMembershipsSectionErrorBoundary } from '@/app/frontend_admin/admin_sales/sales_memberships/components/shell/AdminSalesMembershipsSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_sales/sales_memberships/utils/AdminSalesMembershipsMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

function BrokenChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Simulated render crash');
  return <div>Recovered content</div>;
}

describe('AdminSalesMembershipsSectionErrorBoundary', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('catches a section error, renders alert fallback, and recovers on retry', () => {
    const view = render(
      <AdminSalesMembershipsSectionErrorBoundary sectionName="all_memberships">
        <BrokenChild shouldThrow />
      </AdminSalesMembershipsSectionErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    view.rerender(
      <AdminSalesMembershipsSectionErrorBoundary sectionName="all_memberships">
        <BrokenChild shouldThrow={false} />
      </AdminSalesMembershipsSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sales.SalesError.text_042c862e44' }));
    expect(screen.getByText('Recovered content')).toBeInTheDocument();
  });
});
