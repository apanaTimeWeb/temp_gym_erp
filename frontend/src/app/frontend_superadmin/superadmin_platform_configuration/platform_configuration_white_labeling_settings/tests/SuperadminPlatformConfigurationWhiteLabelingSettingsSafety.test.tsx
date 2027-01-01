import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/components/SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary';
import SuperadminPlatformConfigurationWhiteLabelingSettingsTable from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/components/white_labeling_settings_tables_and_lists/SuperadminPlatformConfigurationWhiteLabelingSettingsTable';
import { mockWhiteLabelDomains } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/mocks/fixtures/SuperadminPlatformConfigurationWhiteLabelingSettingsMockFixtures';
import SuperadminPlatformConfigurationWhiteLabelingSettingsHarness from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/tests/harness/SuperadminPlatformConfigurationWhiteLabelingSettingsHarness';
import {
  sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/utils/SuperadminPlatformConfigurationWhiteLabelingSettingsFeedback';

function ThrowingChild() {
  throw new Error('Synthetic white-labeling section crash');
}

describe('B29 white-labeling settings safety and localization checks', () => {
  it('renders localized Copy domain aria-labels in EN and HI', () => {
    const sample = mockWhiteLabelDomains[0]!;
    const { unmount } = render(
      <SuperadminPlatformConfigurationWhiteLabelingSettingsHarness locale="en">
        <SuperadminPlatformConfigurationWhiteLabelingSettingsTable domains={[sample]} />
      </SuperadminPlatformConfigurationWhiteLabelingSettingsHarness>,
    );
    expect(screen.getByRole('button', { name: `Copy domain ${sample.domain}` })).toBeInTheDocument();
    unmount();

    render(
      <SuperadminPlatformConfigurationWhiteLabelingSettingsHarness locale="hi">
        <SuperadminPlatformConfigurationWhiteLabelingSettingsTable domains={[sample]} />
      </SuperadminPlatformConfigurationWhiteLabelingSettingsHarness>,
    );
    expect(screen.getByRole('button', { name: `डोमेन ${sample.domain} कॉपी करें` })).toBeInTheDocument();
  });

  it('links SectionErrorBoundary alert to its heading and logs sanitized metadata in HI', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

    render(
      <SuperadminPlatformConfigurationWhiteLabelingSettingsHarness locale="hi">
        <SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary onRetry={vi.fn()}>
          <ThrowingChild />
        </SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary>
      </SuperadminPlatformConfigurationWhiteLabelingSettingsHarness>,
    );

    const alert = screen.getByRole('alert');
    const headingId = alert.getAttribute('aria-labelledby');
    expect(headingId).toBeTruthy();
    expect(document.getElementById(headingId!)).toHaveTextContent('अनुभाग लोड नहीं हो सका');
    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin white-labeling section boundary caught render error',
      expect.objectContaining({ name: 'Error', componentStackDepth: expect.any(Number) }),
    );

    loggerSpy.mockRestore();
    consoleSpy.mockRestore();
  });

  it('masks 5xx and SQL/ORM errors while preserving safe 4xx messages', () => {
    const fallback = 'Fallback error';
    expect(
      sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage(
        'Domain conflict detected',
        StatusCodes.INTERNAL_SERVER_ERROR,
        fallback,
      ),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage(
        'SELECT * FROM domains WHERE id = 1',
        StatusCodes.BAD_REQUEST,
        fallback,
      ),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage(
        'PrismaClientKnownRequestError',
        StatusCodes.UNPROCESSABLE_ENTITY,
        fallback,
      ),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage(
        'Domain is already assigned to another gym.',
        StatusCodes.CONFLICT,
        fallback,
      ),
    ).toBe('Domain is already assigned to another gym.');
  });
});
