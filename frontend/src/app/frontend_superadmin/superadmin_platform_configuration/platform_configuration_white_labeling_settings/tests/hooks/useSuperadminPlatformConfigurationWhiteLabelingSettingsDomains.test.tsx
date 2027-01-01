import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SuperadminPlatformConfigurationWhiteLabelingApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/api/superadmin_platform_configuration_white_labeling_settings.api';
import { useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/hooks/useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains';
import { mockWhiteLabelDomains } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/mocks/fixtures/SuperadminPlatformConfigurationWhiteLabelingSettingsMockFixtures';

import type { WhiteLabelDomainsListResponse } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/types/superadmin_platform_configuration_white_labeling_settings.types';
import type { ReactNode } from 'react';

const sessionState = vi.hoisted(() => ({
  user: { id: 'user-a', role: 'superadmin', tenantId: 'tenant-a' } as {
    id: string;
    role: string;
    tenantId?: string | null;
  },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    key === 'ui.custom_domains_could_not_be_loaded_99f44225'
      ? 'Custom domains could not be loaded.'
      : key,
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: sessionState.user }),
}));

vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/api/superadmin_platform_configuration_white_labeling_settings.api', () => ({ SuperadminPlatformConfigurationWhiteLabelingApi: { getDomains: vi.fn(), updateDomainStatus: vi.fn() } }));

describe('useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionState.user = { id: 'user-a', role: 'superadmin', tenantId: 'tenant-a' };
  });

  it('delivers the domain response through the feature Query key boundary', async () => {
    const sampleDomain = mockWhiteLabelDomains[0]!;
    const okEnvelope: WhiteLabelDomainsListResponse = {
      success: true,
      message: 'Loaded',
      data: [sampleDomain],
      meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      requestId: 'req-domains-ok',
    };
    vi.mocked(SuperadminPlatformConfigurationWhiteLabelingApi.getDomains).mockResolvedValue(okEnvelope);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains({ search: '', status: 'all' }), { wrapper });
    await waitFor(() => expect(result.current.data?.data).toEqual([sampleDomain]));
    expect(SuperadminPlatformConfigurationWhiteLabelingApi.getDomains).toHaveBeenCalledWith({ search: '', status: 'all' });
    expect(result.current.data?.meta).toEqual({ total: 1, page: 1, limit: 20, totalPages: 1 });
  });

  it('treats a resolved API failure envelope as a query error and masks SQL/5xx details', async () => {
    const errEnvelope: WhiteLabelDomainsListResponse = {
      success: false,
      message: 'SELECT * FROM white_label_domains failed',
      data: null,
      errorCode: 'TEST_FAILURE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: 'test-domains',
    };
    vi.mocked(SuperadminPlatformConfigurationWhiteLabelingApi.getDomains).mockResolvedValue(errEnvelope);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains({ search: '', status: 'all' }), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
    expect(result.current.error?.message).toBe('Custom domains could not be loaded.');
  });

  it('does not leak placeholderData across actor/tenant scope switches', async () => {
    const domainA = mockWhiteLabelDomains[0]!;
    const domainB = mockWhiteLabelDomains[1]!;
    let resolveSecond!: (value: WhiteLabelDomainsListResponse) => void;
    const secondPromise = new Promise<WhiteLabelDomainsListResponse>((resolve) => {
      resolveSecond = resolve;
    });

    vi.mocked(SuperadminPlatformConfigurationWhiteLabelingApi.getDomains)
      .mockResolvedValueOnce({
        success: true,
        message: 'Loaded A',
        data: [domainA],
        requestId: 'req-a',
      })
      .mockImplementationOnce(() => secondPromise);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result, rerender } = renderHook(
      () => useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains({ search: '', status: 'all' }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.data?.data).toEqual([domainA]));

    sessionState.user = { id: 'user-b', role: 'superadmin', tenantId: 'tenant-b' };
    rerender();

    expect(result.current.data).toBeUndefined();

    resolveSecond({
      success: true,
      message: 'Loaded B',
      data: [domainB],
      requestId: 'req-b',
    });
    await waitFor(() => expect(result.current.data?.data).toEqual([domainB]));
  });
});
