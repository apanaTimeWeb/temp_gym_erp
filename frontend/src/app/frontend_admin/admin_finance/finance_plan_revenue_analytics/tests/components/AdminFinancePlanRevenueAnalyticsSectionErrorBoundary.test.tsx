// RESPONSIBILITY: Verifies section error isolation, sanitized logging, and retry recovery for finance_plan_revenue_analytics.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AdminFinancePlanRevenueAnalyticsSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/shell/AdminFinancePlanRevenueAnalyticsSectionErrorBoundary';
import { logger } from '@/lib/logger';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('boom');
  return <div>Healthy analytics section</div>;
}

describe('AdminFinancePlanRevenueAnalyticsSectionErrorBoundary', () => {
  it('captures section errors, logs sanitized context, and retries cleanly', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn();
    const { rerender } = render(
      <AdminFinancePlanRevenueAnalyticsSectionErrorBoundary sectionId="charts" onRetry={onRetry}>
        <ThrowingChild shouldThrow />
      </AdminFinancePlanRevenueAnalyticsSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('sectionError.title')).toBeInTheDocument();
    expect(logger.error).toHaveBeenCalledWith(
      'AdminFinancePlanRevenueAnalyticsSectionErrorBoundary',
      expect.objectContaining({ module: 'finance_plan_revenue_analytics:charts', name: 'Error' }),
    );

    rerender(
      <AdminFinancePlanRevenueAnalyticsSectionErrorBoundary sectionId="charts" onRetry={onRetry}>
        <ThrowingChild shouldThrow={false} />
      </AdminFinancePlanRevenueAnalyticsSectionErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sectionError.retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Healthy analytics section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
