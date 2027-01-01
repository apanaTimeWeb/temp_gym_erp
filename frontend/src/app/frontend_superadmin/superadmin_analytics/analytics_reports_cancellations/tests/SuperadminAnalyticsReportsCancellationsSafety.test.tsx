import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminAnalyticsReportsCancellationsEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/SuperadminAnalyticsReportsCancellationsEmptyState';
import { SuperadminAnalyticsReportsCancellationsSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/SuperadminAnalyticsReportsCancellationsSectionErrorBoundary';
import hiMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/locales/analytics_reports_cancellations_hi.json';
import { sanitizeSuperadminAnalyticsReportsCancellationsMessage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/utils/SuperadminAnalyticsReportsCancellationsFeedback';
import { formatCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/utils/SuperadminAnalyticsReportsCancellationsFormatCurrency';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

function BrokenChild(): never {
  throw new Error('Synthetic render crash');
}

describe('analytics_reports_cancellations safety, currency, boundary, and HI locale', () => {
  it('formats trimmed/lowercase currency codes, handles 0/3-digit subunits, and guards non-finite amounts', () => {
    expect(formatCurrency(150050, ' inr ', 'en-IN')).toContain('1,500.50');
    expect(formatCurrency(500, 'jpy', 'ja-JP')).toContain('500');
    expect(formatCurrency(1234, 'bhd', 'en-US')).toContain('1.234');
    expect(formatCurrency(Number.NaN, 'INR', 'en-IN')).toBe('—');
    expect(formatCurrency(Number.POSITIVE_INFINITY, 'INR', 'en-IN')).toBe('—');
    expect(formatCurrency(100, 'XX', 'en-IN')).toBe('—');
  });

  it('masks 5xx, empty, and SQL/stack error messages while preserving safe 4xx messages', () => {
    const fallback = 'Fallback message';
    expect(
      sanitizeSuperadminAnalyticsReportsCancellationsMessage(
        'DB error details',
        StatusCodes.INTERNAL_SERVER_ERROR,
        fallback,
      ),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminAnalyticsReportsCancellationsMessage(
        'SELECT * FROM tenants',
        StatusCodes.BAD_REQUEST,
        fallback,
      ),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminAnalyticsReportsCancellationsMessage('   ', StatusCodes.BAD_REQUEST, fallback),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminAnalyticsReportsCancellationsMessage(
        'Date range is invalid.',
        StatusCodes.BAD_REQUEST,
        fallback,
      ),
    ).toBe('Date range is invalid.');
  });

  it('links SectionErrorBoundary alert to heading via aria-labelledby and logs sanitized metadata', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <SuperadminAnalyticsReportsCancellationsSectionErrorBoundary>
            <BrokenChild />
          </SuperadminAnalyticsReportsCancellationsSectionErrorBoundary>
        </NextIntlClientProvider>,
      );

      const alert = screen.getByTestId('analytics_reports_cancellations-section-error-boundary');
      const heading = screen.getByRole('heading', { name: 'अनुभाग लोड नहीं हो सका' });
      expect(alert).toHaveAttribute('aria-labelledby', heading.getAttribute('id'));
      expect(logger.error).toHaveBeenCalledWith(
        'analytics_reports_cancellations section error boundary caught error',
        expect.objectContaining({ name: 'Error', hasStack: true }),
      );
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('renders Hindi empty-state copy without missing keys or ASCII ellipsis in exporting_6cf5a1d2', () => {
    expect(hiMessages.superadmin_analytics_reports.ui.exporting_6cf5a1d2).toBe('निर्यात हो रहा है…');
    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <SuperadminAnalyticsReportsCancellationsEmptyState isFiltered onClearFilters={vi.fn()} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('heading', { name: 'रिपोर्ट डेटा उपलब्ध नहीं है' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'फ़िल्टर साफ़ करें' })).toBeInTheDocument();
  });
});
