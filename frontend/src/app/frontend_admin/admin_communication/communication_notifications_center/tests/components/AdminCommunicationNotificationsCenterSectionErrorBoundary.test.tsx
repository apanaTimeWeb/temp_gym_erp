// RESPONSIBILITY: Verifies section ErrorBoundary isolates render crashes and recovers on Retry.
// DATA FLOW: Throwing child -> SectionErrorBoundary -> localized alert -> Retry -> recovered child.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_communication/communication_notifications_center/locales/admin_communication_notifications_center_en.json';
import { AdminCommunicationNotificationsCenterSectionErrorBoundary } from '@/app/frontend_admin/admin_communication/communication_notifications_center/components/shell/AdminCommunicationNotificationsCenterSectionErrorBoundary';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } }));

function CrashOnce({ shouldCrash }: { shouldCrash: boolean }) {
  if (shouldCrash) throw new Error('boom');
  return <div>Recovered notifications section</div>;
}

describe('AdminCommunicationNotificationsCenterSectionErrorBoundary', () => {
  it('catches render errors and recovers when Retry is clicked', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminCommunicationNotificationsCenterSectionErrorBoundary sectionName="client">
          <CrashOnce shouldCrash={true} />
        </AdminCommunicationNotificationsCenterSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('notifications-section-error-client')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminCommunicationNotificationsCenterSectionErrorBoundary sectionName="client">
          <CrashOnce shouldCrash={false} />
        </AdminCommunicationNotificationsCenterSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered notifications section')).toBeTruthy();
    spy.mockRestore();
  });
});
