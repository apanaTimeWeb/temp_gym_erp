import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SuperadminAffiliatesManagementErrorBoundary } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/SuperadminAffiliatesManagementErrorBoundary';


vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
const loggerError = vi.hoisted(() => vi.fn());
vi.mock('@/lib/logger', () => ({ logger: { error: loggerError, warn: vi.fn(), info: vi.fn(), debug: vi.fn() } }));
const ExplodingChild = ({ fail }: { fail: boolean }) => {
  if (fail) throw new Error('render failure');
  return <span>Recovered content</span>;
};
describe('affiliates_management local error boundary', () => {
  it('isolates a render failure, binds aria-labelledby, logs sanitized metadata, and exposes an actionable retry', () => {
    const { rerender } = render(<SuperadminAffiliatesManagementErrorBoundary><ExplodingChild fail={true} /></SuperadminAffiliatesManagementErrorBoundary>);
    const alert = screen.getByRole('alert');
    const heading = screen.getByTestId('SuperadminAffiliatesManagementErrorBoundary-error-message');
    expect(alert.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(loggerError).toHaveBeenCalledWith(
      'affiliates_management section error boundary caught render failure',
      expect.objectContaining({ name: 'Error', hasStack: true }),
    );
    rerender(<SuperadminAffiliatesManagementErrorBoundary><ExplodingChild fail={false} /></SuperadminAffiliatesManagementErrorBoundary>);
    fireEvent.click(screen.getByRole('button', { name: 'ui.retry' }));
    expect(screen.getByText('Recovered content')).toBeTruthy();
  });
});
