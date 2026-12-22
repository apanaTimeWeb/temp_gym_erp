import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminPlatformConfigurationIntegrationsManagementSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/components/SuperadminPlatformConfigurationIntegrationsManagementSectionErrorBoundary';
import SuperadminPlatformConfigurationIntegrationsManagementHarness from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/tests/harness/SuperadminPlatformConfigurationIntegrationsManagementHarness';
import {
  createSuperadminPlatformConfigurationIntegrationsFormApiError,
  sanitizeSuperadminPlatformConfigurationIntegrationsMessage,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/utils/SuperadminPlatformConfigurationIntegrationsManagementFormApiErrors';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

function ThrowingChild(): never {
  throw new Error('secret-api-key-leak');
}

describe('SuperadminPlatformConfigurationIntegrationsManagementSafety', () => {
  it('links SectionErrorBoundary alert with aria-labelledby in Hindi and logs non-PII metadata', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <SuperadminPlatformConfigurationIntegrationsManagementHarness locale="hi">
        <SuperadminPlatformConfigurationIntegrationsManagementSectionErrorBoundary>
          <ThrowingChild />
        </SuperadminPlatformConfigurationIntegrationsManagementSectionErrorBoundary>
      </SuperadminPlatformConfigurationIntegrationsManagementHarness>,
    );

    const alert = screen.getByRole('alert');
    const labelledBy = alert.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)).toHaveTextContent('अनुभाग लोड नहीं हो सका');
    expect(logger.error).toHaveBeenCalledWith(
      'Superadmin integrations section boundary caught render error',
      expect.objectContaining({ name: 'Error' }),
    );
    consoleSpy.mockRestore();
  });

  it('masks 5xx, empty, and SQL/ORM leaks while preserving safe 4xx messages', () => {
    expect(
      sanitizeSuperadminPlatformConfigurationIntegrationsMessage('Invalid webhook label', StatusCodes.BAD_REQUEST, 'fallback'),
    ).toBe('Invalid webhook label');
    expect(
      sanitizeSuperadminPlatformConfigurationIntegrationsMessage('Invalid webhook label', StatusCodes.INTERNAL_SERVER_ERROR, 'fallback'),
    ).toBe('fallback');
    expect(
      createSuperadminPlatformConfigurationIntegrationsFormApiError(
        { message: 'SELECT * FROM api_keys WHERE secret = 1', statusCode: StatusCodes.BAD_REQUEST },
        'fallback',
      ).message,
    ).toBe('fallback');
  });
});
