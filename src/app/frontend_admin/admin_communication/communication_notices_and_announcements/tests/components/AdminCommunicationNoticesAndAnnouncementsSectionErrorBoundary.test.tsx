// RESPONSIBILITY: Verifies section ErrorBoundary isolates render crashes and recovers on Retry.
// DATA FLOW: Throwing child -> SectionErrorBoundary -> localized alert -> Retry -> recovered child.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/locales/admin_communication_notices_and_announcements_en.json';
import { AdminCommunicationNoticesAndAnnouncementsSectionErrorBoundary } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/components/shell/AdminCommunicationNoticesAndAnnouncementsSectionErrorBoundary';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } }));

function CrashOnce({ shouldCrash }: { shouldCrash: boolean }) {
  if (shouldCrash) throw new Error('boom');
  return <div>Recovered announcements section</div>;
}

describe('AdminCommunicationNoticesAndAnnouncementsSectionErrorBoundary', () => {
  it('catches render errors and recovers when Retry is clicked', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminCommunicationNoticesAndAnnouncementsSectionErrorBoundary sectionName="table">
          <CrashOnce shouldCrash={true} />
        </AdminCommunicationNoticesAndAnnouncementsSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('announcements-section-error-table')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminCommunicationNoticesAndAnnouncementsSectionErrorBoundary sectionName="table">
          <CrashOnce shouldCrash={false} />
        </AdminCommunicationNoticesAndAnnouncementsSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered announcements section')).toBeTruthy();
    spy.mockRestore();
  });
});
