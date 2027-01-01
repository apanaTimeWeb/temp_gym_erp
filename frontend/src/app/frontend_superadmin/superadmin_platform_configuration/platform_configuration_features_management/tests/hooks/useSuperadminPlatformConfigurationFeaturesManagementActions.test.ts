import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useSuperadminPlatformConfigurationFeaturesManagementActions } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementActions';

import type { SuperadminPlatformConfigurationFeaturesActionsConfig } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management_actions.types';

const confirm = vi.fn().mockResolvedValue(true);
vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({ useConfirm: () => ({ confirm }) }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe('useSuperadminPlatformConfigurationFeaturesManagementActions', () => {
  it('sends the selected flag id, next state, and stable idempotency key to the supplied mutation boundary', async () => {
    confirm.mockResolvedValue(true);
    const updateFeatureFlagStatus = vi.fn<SuperadminPlatformConfigurationFeaturesActionsConfig['updateFeatureFlagStatus']>().mockResolvedValue({
      success: true,
      message: 'Updated',
      data: { id: 'flag-1', name: 'Live chat', description: 'Live chat support', isGlobalEnabled: true, enabledTenantIds: [] },
      requestId: 'req-1',
    });
    const updateFlag = vi.fn<SuperadminPlatformConfigurationFeaturesActionsConfig['updateFlag']>();
    const config: SuperadminPlatformConfigurationFeaturesActionsConfig = { updateFeatureFlagStatus, updateFlag, rolloutFlag: null };
    const { result } = renderHook(() => useSuperadminPlatformConfigurationFeaturesManagementActions(config, (key) => key));
    await result.current.handleToggle({ id: 'flag-1', name: 'Live chat', description: 'Live chat support', isGlobalEnabled: false, enabledTenantIds: [] });
    expect(updateFeatureFlagStatus).toHaveBeenCalledWith(expect.objectContaining({ id: 'flag-1', enabled: true, idempotencyKey: expect.any(String) }));
  });
});
