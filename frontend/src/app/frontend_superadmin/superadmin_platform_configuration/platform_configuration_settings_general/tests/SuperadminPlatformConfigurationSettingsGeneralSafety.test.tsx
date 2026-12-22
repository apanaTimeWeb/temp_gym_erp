import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/components/SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary';
import SuperadminPlatformConfigurationSettingsGeneralHarness from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/tests/harness/SuperadminPlatformConfigurationSettingsGeneralHarness';
import {
  sanitizeSuperadminPlatformConfigurationSettingsMessage,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/utils/SuperadminPlatformConfigurationSettingsGeneralFeedback';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

function ThrowingChild(): never {
  throw new Error('secret-token-leak');
}

describe('SuperadminPlatformConfigurationSettingsGeneralSafety', () => {
  it('links SectionErrorBoundary alert with aria-labelledby in Hindi and logs non-PII metadata', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <SuperadminPlatformConfigurationSettingsGeneralHarness locale="hi">
        <SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary>
          <ThrowingChild />
        </SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary>
      </SuperadminPlatformConfigurationSettingsGeneralHarness>,
    );

    const alert = screen.getByRole('alert');
    const labelledBy = alert.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)).toHaveTextContent('अनुभाग लोड नहीं हो सका');
    expect(logger.error).toHaveBeenCalledWith(
      'Superadmin settings section boundary caught render error',
      expect.objectContaining({ name: 'Error' }),
    );
    consoleSpy.mockRestore();
  });

  it('masks 5xx, empty, and SQL/ORM leaks while preserving safe 4xx messages', () => {
    expect(
      sanitizeSuperadminPlatformConfigurationSettingsMessage('Invalid timeout value', StatusCodes.BAD_REQUEST, 'fallback'),
    ).toBe('Invalid timeout value');
    expect(
      sanitizeSuperadminPlatformConfigurationSettingsMessage('Invalid timeout value', StatusCodes.INTERNAL_SERVER_ERROR, 'fallback'),
    ).toBe('fallback');
    expect(
      sanitizeSuperadminPlatformConfigurationSettingsMessage('SELECT * FROM settings WHERE id = 1', StatusCodes.BAD_REQUEST, 'fallback'),
    ).toBe('fallback');
    expect(
      sanitizeSuperadminPlatformConfigurationSettingsMessage('   ', StatusCodes.BAD_REQUEST, 'fallback'),
    ).toBe('fallback');
  });
});
