import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { featuresApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api';
import { useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteCreateMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteCreateMutation';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api', () => ({ featuresApi: { createReleaseNote: vi.fn() } }));

describe('useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteCreateMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePermissions).mockReturnValue({
      can: () => false,
      user: { id: 'sa-1', name: 'SA', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
    });
  });

  it('creates a release note through the feature API', async () => {
    vi.mocked(featuresApi.createReleaseNote).mockResolvedValue({
      success: true,
      message: 'Created',
      data: { id: 'note-1', title: 'Release', version: 'v1', content: 'Content', date: '2026-12-20T00:00:00.000Z', isPublished: true },
      requestId: 'req-1',
    });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteCreateMutation(), { wrapper });
    await result.current.mutateAsync({ data: { title: 'Release', version: 'v1', content: 'Content' }, idempotencyKey: 'key-1' });
    expect(featuresApi.createReleaseNote).toHaveBeenCalledWith(expect.objectContaining({ title: 'Release' }), 'key-1');
  });
});
