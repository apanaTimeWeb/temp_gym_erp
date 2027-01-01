import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/components/SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary';
import SuperadminPlatformConfigurationFeaturesManagementHarness from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/tests/harness/SuperadminPlatformConfigurationFeaturesManagementHarness';
import {
  createSuperadminPlatformConfigurationFeaturesManagementFormApiError,
  sanitizeSuperadminPlatformConfigurationFeaturesMessage,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/utils/SuperadminPlatformConfigurationFeaturesManagementFormApiErrors';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

function ThrowingChild(): never {
  throw new Error('sensitive feature stack detail');
}

describe('SuperadminPlatformConfigurationFeaturesManagementSafety', () => {
  it('links SectionErrorBoundary alert with aria-labelledby in Hindi and logs non-PII metadata', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <SuperadminPlatformConfigurationFeaturesManagementHarness locale="hi">
        <SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary>
          <ThrowingChild />
        </SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary>
      </SuperadminPlatformConfigurationFeaturesManagementHarness>,
    );

    const alert = screen.getByRole('alert');
    const labelledBy = alert.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)).toHaveTextContent('अनुभाग लोड नहीं हो सका');
    expect(logger.error).toHaveBeenCalledWith(
      'Features management section error boundary caught error',
      expect.objectContaining({ name: 'Error' }),
    );
    consoleSpy.mockRestore();
  });

  it('masks 5xx, empty, and SQL/ORM leaks while preserving safe 4xx messages', () => {
    expect(
      sanitizeSuperadminPlatformConfigurationFeaturesMessage('Flag name already exists', StatusCodes.CONFLICT, 'fallback'),
    ).toBe('Flag name already exists');
    expect(
      sanitizeSuperadminPlatformConfigurationFeaturesMessage('Flag name already exists', StatusCodes.INTERNAL_SERVER_ERROR, 'fallback'),
    ).toBe('fallback');
    expect(
      createSuperadminPlatformConfigurationFeaturesManagementFormApiError(
        { message: 'SELECT * FROM feature_flags WHERE id = 1', statusCode: StatusCodes.BAD_REQUEST },
        'fallback',
      ).message,
    ).toBe('fallback');
  });
});
