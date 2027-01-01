import React from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { NextIntlClientProvider } from 'next-intl';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';
import { logger } from '@/lib/logger';

import { SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/api/superadmin_platform_configuration_release_notes.query_keys';
import { SuperadminPlatformConfigurationReleaseNotesMain } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/components/SuperadminPlatformConfigurationReleaseNotesMain';
import { SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/components/SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary';
import hiMessages from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/locales/platform_configuration_release_notes_hi.json';
import {
  resetSuperadminPlatformConfigurationReleaseNotesMainMocks,
  startSuperadminPlatformConfigurationReleaseNotesMainMocks,
  stopSuperadminPlatformConfigurationReleaseNotesMainMocks,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/tests/harness/bootstrap';
import {
  createSuperadminPlatformConfigurationReleaseNotesFormApiError,
  sanitizeSuperadminPlatformConfigurationReleaseNotesMessage,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/utils/SuperadminPlatformConfigurationReleaseNotesFormApiErrors';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'superadmin', tenantId: 'global' },
  }),
}));

function renderHi(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <NextIntlClientProvider locale="hi" messages={hiMessages}>
      <QueryClientProvider client={client}>
        <ConfirmProvider>{ui}</ConfirmProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

function ThrowingChild() {
  throw new Error('Synthetic release notes section crash');
}

describe('B30 release notes safety, scoping, and HI localization checks', () => {
  beforeAll(() => startSuperadminPlatformConfigurationReleaseNotesMainMocks());
  afterEach(() => resetSuperadminPlatformConfigurationReleaseNotesMainMocks());
  afterAll(() => stopSuperadminPlatformConfigurationReleaseNotesMainMocks());

  it('renders localized HI validation messages when submitting an empty release note', async () => {
    renderHi(<SuperadminPlatformConfigurationReleaseNotesMain />);
    await screen.findByText('v2.1.0');

    fireEvent.click(
      screen.getByTestId(
        'superadmin_platform_configuration_features-superadmin-features-release-notes-panel-release-notes-panel-submit',
      ),
    );

    expect(
      await screen.findByTestId(
        'superadmin_platform_configuration_features-superadmin-features-release-notes-panel-release-notes-version-error',
      ),
    ).toHaveTextContent('संस्करण आवश्यक है');
    expect(
      screen.getByTestId(
        'superadmin_platform_configuration_features-superadmin-features-release-notes-panel-release-notes-title-error',
      ),
    ).toHaveTextContent('शीर्षक आवश्यक है');
    expect(
      screen.getByTestId(
        'superadmin_platform_configuration_features-superadmin-features-release-notes-panel-release-notes-content-error',
      ),
    ).toHaveTextContent('सामग्री आवश्यक है');
  });

  it('links SectionErrorBoundary alert to its heading and logs sanitized metadata in HI', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

    renderHi(
      <SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary onRetry={vi.fn()}>
        <ThrowingChild />
      </SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary>,
    );

    const alert = screen.getByRole('alert');
    const headingId = alert.getAttribute('aria-labelledby');
    expect(headingId).toBeTruthy();
    expect(document.getElementById(headingId!)).toHaveTextContent('अनुभाग लोड नहीं हो सका');
    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin release notes section boundary caught render error',
      expect.objectContaining({ name: 'Error', componentStackDepth: expect.any(Number) }),
    );

    loggerSpy.mockRestore();
    consoleSpy.mockRestore();
  });

  it('masks 5xx and SQL/ORM errors while preserving safe 4xx validation messages', () => {
    const fallback = 'Safe fallback';
    expect(
      sanitizeSuperadminPlatformConfigurationReleaseNotesMessage(
        'Release note save failed',
        StatusCodes.INTERNAL_SERVER_ERROR,
        fallback,
      ),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminPlatformConfigurationReleaseNotesMessage(
        'SELECT * FROM release_notes WHERE id = 1',
        StatusCodes.BAD_REQUEST,
        fallback,
      ),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminPlatformConfigurationReleaseNotesMessage(
        'Version tag already exists.',
        StatusCodes.CONFLICT,
        fallback,
      ),
    ).toBe('Version tag already exists.');

    const apiError = createSuperadminPlatformConfigurationReleaseNotesFormApiError(
      {
        message: 'PrismaClientKnownRequestError',
        statusCode: StatusCodes.BAD_REQUEST,
        validationErrors: [
          { field: 'version', message: 'DELETE FROM release_notes failed' },
          { field: 'title', message: 'Title must be at most 120 characters.' },
        ],
      },
      fallback,
    );
    expect(apiError.message).toBe(fallback);
    expect(apiError.validationErrors).toEqual([
      { field: 'version', message: fallback },
      { field: 'title', message: 'Title must be at most 120 characters.' },
    ]);
  });

  it('scopes query keys strictly by tenant, user, and role', () => {
    const keyA = SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_QUERY_KEYS.scopedNotes({
      tenantId: 'tenant-1',
      userId: 'user-1',
      role: 'superadmin',
    });
    const keyB = SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_QUERY_KEYS.scopedNotes({
      tenantId: 'tenant-2',
      userId: 'user-1',
      role: 'superadmin',
    });
    expect(keyA).not.toEqual(keyB);
    expect(keyA).toEqual([
      'superadmin_platform_configuration',
      'platform_configuration_release_notes',
      'tenant-1:user-1:superadmin',
      'notes',
    ]);
  });
});
