import React from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import SuperadminPlatformConfigurationWhiteLabelingSettingsMain from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/components/white_labeling_settings_main/SuperadminPlatformConfigurationWhiteLabelingSettingsMain';
import { SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/components/SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary';
import { useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/hooks/useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains';
import { useSuperadminPlatformConfigurationWhiteLabelingSettingsUrlState } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/hooks/useSuperadminPlatformConfigurationWhiteLabelingSettingsUrlState';
import messages from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/locales/superadmin_platform_configuration_white_labeling_settings_en.json';
import { mockWhiteLabelDomains } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/mocks/fixtures/SuperadminPlatformConfigurationWhiteLabelingSettingsMockFixtures';

vi.mock(
  '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/hooks/useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains',
  () => ({ useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains: vi.fn() }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/hooks/useSuperadminPlatformConfigurationWhiteLabelingSettingsUrlState',
  () => ({ useSuperadminPlatformConfigurationWhiteLabelingSettingsUrlState: vi.fn() }),
);

const mockedUseDomains = vi.mocked(useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains);
const mockedUseUrlState = vi.mocked(useSuperadminPlatformConfigurationWhiteLabelingSettingsUrlState);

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
  throw new Error('Synthetic white-labeling table crash');
}

type DomainsQueryResult = ReturnType<typeof useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains>;

function buildDomainsQueryState(overrides: {
  isPending: boolean;
  isError: boolean;
  data: DomainsQueryResult['data'];
  refetch: ReturnType<typeof vi.fn>;
}): DomainsQueryResult {
  return overrides as unknown as DomainsQueryResult;
}

describe('SuperadminPlatformConfigurationWhiteLabelingSettingsMain', () => {
  beforeEach(() => {
    mockedUseDomains.mockReset();
    mockedUseUrlState.mockReset();
    mockedUseUrlState.mockReturnValue({
      search: '',
      status: 'all',
      setState: vi.fn(),
    });
  });

  it('renders loading and retryable error states', () => {
    const refetch = vi.fn();
    mockedUseDomains.mockReturnValue(buildDomainsQueryState({
      isPending: true,
      isError: false,
      data: undefined,
      refetch,
    }));

    const { unmount } = renderWithProviders(<SuperadminPlatformConfigurationWhiteLabelingSettingsMain />);
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    unmount();

    mockedUseDomains.mockReturnValue(buildDomainsQueryState({
      isPending: false,
      isError: true,
      data: undefined,
      refetch,
    }));
    renderWithProviders(<SuperadminPlatformConfigurationWhiteLabelingSettingsMain />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('superadmin_platform_configuration_white_labeling-superadmin-white-labeling-error-state-error-state-try-again'));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renders domain rows, syncs search filters, and isolates section crashes', () => {
    const setState = vi.fn();
    mockedUseUrlState.mockReturnValue({ search: '', status: 'all', setState });
    mockedUseDomains.mockReturnValue(buildDomainsQueryState({
      isPending: false,
      isError: false,
      data: { success: true, message: 'OK', data: mockWhiteLabelDomains, requestId: 'req-1' },
      refetch: vi.fn(),
    }));

    renderWithProviders(<SuperadminPlatformConfigurationWhiteLabelingSettingsMain />);
    expect(screen.getByTestId('superadmin_platform_configuration_white_labeling-superadmin-white-labeling-main-page-ready')).toBeInTheDocument();

    fireEvent.change(
      screen.getByTestId('superadmin_platform_configuration_white_labeling-superadmin-white-labeling-main-superadmin-white-labeling-search'),
      { target: { value: 'gym' } },
    );
    expect(setState).toHaveBeenCalledWith({ search: 'gym' });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onRetry = vi.fn();
    renderWithProviders(
      <SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary onRetry={onRetry}>
        <ThrowingSection />
      </SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary>,
    );
    expect(screen.getByTestId('superadmin_platform_configuration_white_labeling-section-error-boundary')).toHaveAttribute('role', 'alert');
    fireEvent.click(screen.getByTestId('superadmin_platform_configuration_white_labeling-section-retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
    consoleSpy.mockRestore();
  });
});
