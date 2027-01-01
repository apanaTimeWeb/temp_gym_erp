import React from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminPlatformConfigurationSettingsGeneralMain from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/components/settings_general_main/SuperadminPlatformConfigurationSettingsGeneralMain';
import { SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/components/SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary';
import { useSuperadminPlatformConfigurationSettingsGeneralMain } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/hooks/useSuperadminPlatformConfigurationSettingsGeneralMain';
import messages from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/locales/superadmin_platform_configuration_settings_general_en.json';

vi.mock(
  '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/hooks/useSuperadminPlatformConfigurationSettingsGeneralMain',
  () => ({ useSuperadminPlatformConfigurationSettingsGeneralMain: vi.fn() }),
);

const mockedUseMain = vi.mocked(useSuperadminPlatformConfigurationSettingsGeneralMain);

type MainVm = ReturnType<typeof useSuperadminPlatformConfigurationSettingsGeneralMain>;

function createQueryStub(overrides: Partial<MainVm['query']>): MainVm['query'] {
  return {
    isPending: false,
    isError: false,
    refetch: vi.fn<MainVm['query']['refetch']>(),
    ...overrides,
  } as MainVm['query'];
}

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function ThrowingChild() {
  throw new Error('Synthetic settings crash');
}

describe('SuperadminPlatformConfigurationSettingsGeneralMain', () => {
  beforeEach(() => {
    mockedUseMain.mockReset();
  });

  it('renders loading and retryable error states', () => {
    const refetch = vi.fn<MainVm['query']['refetch']>();
    mockedUseMain.mockReturnValue({
      query: createQueryStub({ isPending: true, isError: false, refetch }),
      isUpdating: false,
      variables: undefined,
      settings: [],
      groupedSettings: {},
      editedValues: {},
      setEditedValues: vi.fn(),
      handleSave: vi.fn(),
      updateSetting: vi.fn(),
      updateError: null,
    });

    const { unmount } = renderWithIntl(<SuperadminPlatformConfigurationSettingsGeneralMain />);
    expect(screen.getByTestId('superadmin_platform_configuration_settings-superadmin-settings-main-page')).toHaveAttribute(
      'aria-busy',
      'true',
    );
    unmount();

    mockedUseMain.mockReturnValue({
      query: createQueryStub({ isPending: false, isError: true, refetch }),
      isUpdating: false,
      variables: undefined,
      settings: [],
      groupedSettings: {},
      editedValues: {},
      setEditedValues: vi.fn(),
      handleSave: vi.fn(),
      updateSetting: vi.fn(),
      updateError: null,
    });
    renderWithIntl(<SuperadminPlatformConfigurationSettingsGeneralMain />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('supports password visibility toggle on sensitive fields and saving edited values', async () => {
    const handleSave = vi.fn().mockResolvedValue(undefined);
    const setEditedValues = vi.fn();
    mockedUseMain.mockReturnValue({
      query: createQueryStub({ isPending: false, isError: false }),
      isUpdating: false,
      variables: undefined,
      settings: [],
      groupedSettings: {
        integrations: [
          {
            id: 's_key',
            key: 'STRIPE_API_KEY',
            value: '',
            description: 'Master secret key',
            category: 'integrations',
            dataType: 'string',
          },
        ],
      },
      editedValues: { s_key: 'sk_test_123' },
      setEditedValues,
      handleSave,
      updateSetting: vi.fn(),
      updateError: null,
    });

    renderWithIntl(<SuperadminPlatformConfigurationSettingsGeneralMain />);
    const input = screen.getByTestId('superadmin_platform_configuration_settings-setting-s_key-value') as HTMLInputElement;
    expect(input.type).toBe('password');

    const toggleBtn = screen.getByTestId('superadmin_platform_configuration_settings-toggle-secret-s_key');
    fireEvent.click(toggleBtn);
    expect(input.type).toBe('text');

    fireEvent.click(screen.getByTestId('superadmin_platform_configuration_settings-superadmin-settings-main-superadmin-settings-main-button'));
    await waitFor(() => {
      expect(handleSave).toHaveBeenCalledWith('s_key');
    });
  });

  it('renders empty state and isolates render errors inside SectionErrorBoundary', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onRetry = vi.fn();
    mockedUseMain.mockReturnValue({
      query: createQueryStub({ isPending: false, isError: false }),
      isUpdating: false,
      variables: undefined,
      settings: [],
      groupedSettings: {},
      editedValues: {},
      setEditedValues: vi.fn(),
      handleSave: vi.fn(),
      updateSetting: vi.fn(),
      updateError: null,
    });

    renderWithIntl(
      <>
        <SuperadminPlatformConfigurationSettingsGeneralMain />
        <SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary onRetry={onRetry}>
          <ThrowingChild />
        </SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary>
      </>,
    );

    expect(screen.getByTestId('superadmin_platform_configuration_settings-empty-state')).toBeInTheDocument();
    expect(screen.getByTestId('superadmin_platform_configuration_settings-section-error-boundary')).toHaveAttribute('role', 'alert');
    fireEvent.click(screen.getByTestId('superadmin_platform_configuration_settings-section-retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);

    consoleSpy.mockRestore();
  });
});
