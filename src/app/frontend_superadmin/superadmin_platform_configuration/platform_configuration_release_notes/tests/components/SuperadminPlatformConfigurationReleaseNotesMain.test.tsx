import React from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { NextIntlClientProvider } from 'next-intl';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import { SuperadminPlatformConfigurationReleaseNotesMain } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/components/SuperadminPlatformConfigurationReleaseNotesMain';
import SuperadminPlatformConfigurationReleaseNotesPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/components/SuperadminPlatformConfigurationReleaseNotesPageSuspenseSkeleton';
import { SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/components/SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary';
import { SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/config/superadmin_platform_configuration_release_notes.url_config';
import messages from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/locales/platform_configuration_release_notes_en.json';
import {
  platform_configuration_release_notesMockServer,
  resetSuperadminPlatformConfigurationReleaseNotesMainMocks,
  startSuperadminPlatformConfigurationReleaseNotesMainMocks,
  stopSuperadminPlatformConfigurationReleaseNotesMainMocks,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/tests/harness/bootstrap';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'superadmin', tenantId: 'global' },
  }),
}));

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={queryClient}>
        <ConfirmProvider>{ui}</ConfirmProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

function ThrowingSection() {
  throw new Error('Synthetic section failure');
}

describe('SuperadminPlatformConfigurationReleaseNotesMain', () => {
  beforeAll(() => startSuperadminPlatformConfigurationReleaseNotesMainMocks());
  afterEach(() => resetSuperadminPlatformConfigurationReleaseNotesMainMocks());
  afterAll(() => stopSuperadminPlatformConfigurationReleaseNotesMainMocks());

  it('renders loading skeleton then fixture-backed release notes', async () => {
    renderWithProviders(<SuperadminPlatformConfigurationReleaseNotesMain />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(await screen.findByTestId('platform_configuration_release_notes-main-ready')).toBeInTheDocument();
    expect(await screen.findByText('v2.1.0')).toBeInTheDocument();
    expect(screen.getByText('WhatsApp Alerts Live')).toBeInTheDocument();
  });

  it('renders error fallback and retries cleanly', async () => {
    platform_configuration_release_notesMockServer.use(
      http.get(`*${SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.BASE}`, () =>
        HttpResponse.json(
          {
            success: false,
            message: 'Failed',
            data: null,
            error: 'Failed',
            errorCode: 'INTERNAL_SERVER_ERROR',
            statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            requestId: crypto.randomUUID(),
          },
          { status: StatusCodes.INTERNAL_SERVER_ERROR },
        ),
      ),
    );
    renderWithProviders(<SuperadminPlatformConfigurationReleaseNotesMain />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    resetSuperadminPlatformConfigurationReleaseNotesMainMocks();
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('v2.1.0')).toBeInTheDocument();
  });

  it('renders empty state when backend returns zero release notes', async () => {
    platform_configuration_release_notesMockServer.use(
      http.get(`*${SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.BASE}`, () =>
        HttpResponse.json({
          success: true,
          message: 'Empty',
          data: { flags: [], notes: [] },
          requestId: crypto.randomUUID(),
        }),
      ),
    );
    renderWithProviders(<SuperadminPlatformConfigurationReleaseNotesMain />);
    expect(await screen.findByTestId('superadmin_platform_configuration_features-superadmin-features-release-notes-panel-notes-panel-empty-state')).toBeInTheDocument();
  });

  it('validates empty publish submit and allows publishing and deleting after confirmation', async () => {
    renderWithProviders(<SuperadminPlatformConfigurationReleaseNotesMain />);
    await screen.findByText('v2.1.0');

    fireEvent.click(screen.getByTestId('superadmin_platform_configuration_features-superadmin-features-release-notes-panel-release-notes-panel-submit'));
    expect(await screen.findByTestId('superadmin_platform_configuration_features-superadmin-features-release-notes-panel-release-notes-version-error')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('superadmin_platform_configuration_features-superadmin-features-release-notes-panel-notes-panel-version-input'), {
      target: { value: 'v3.0.0' },
    });
    fireEvent.change(screen.getByTestId('superadmin_platform_configuration_features-superadmin-features-release-notes-panel-notes-panel-title-input'), {
      target: { value: 'Billing Webhook Upgrade' },
    });
    fireEvent.change(screen.getByTestId('superadmin_platform_configuration_features-superadmin-features-release-notes-panel-notes-panel-content-input'), {
      target: { value: 'Improved retry backoff and idempotency keys.' },
    });
    fireEvent.click(screen.getByTestId('superadmin_platform_configuration_features-superadmin-features-release-notes-panel-release-notes-panel-submit'));

    const publishDialog = await screen.findByRole('dialog');
    fireEvent.click(publishDialog.querySelector('button[type="button"]:last-of-type') as HTMLElement);

    await waitFor(() => {
      expect(screen.getByText('Billing Webhook Upgrade')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('superadmin_platform_configuration_features-release-note-delete-rn1'));
    const deleteDialog = await screen.findByRole('dialog');
    fireEvent.click(deleteDialog.querySelector('button[type="button"]:last-of-type') as HTMLElement);

    await waitFor(() => {
      expect(screen.queryByText('WhatsApp Alerts Live')).not.toBeInTheDocument();
    });
  });

  it('isolates render failures inside SectionErrorBoundary and renders suspense skeleton', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onRetry = vi.fn();

    renderWithProviders(
      <>
        <SuperadminPlatformConfigurationReleaseNotesPageSuspenseSkeleton />
        <SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary onRetry={onRetry}>
          <ThrowingSection />
        </SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary>
      </>,
    );

    expect(screen.getByTestId('platform_configuration_release_notes-route-loading')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByTestId('platform_configuration_release_notes-section-error-boundary')).toHaveAttribute('role', 'alert');
    fireEvent.click(screen.getByTestId('platform_configuration_release_notes-section-retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);

    consoleSpy.mockRestore();
  });
});
