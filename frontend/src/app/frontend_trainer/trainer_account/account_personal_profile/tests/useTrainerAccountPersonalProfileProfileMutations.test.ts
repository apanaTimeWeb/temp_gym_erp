import { act, renderHook } from '@testing-library/react';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useTrainerProfileMutations } from '@/app/frontend_trainer/trainer_account/account_personal_profile/hooks/useTrainerAccountPersonalProfileProfileMutations';




const { invalidateQueries, setQueryData, api, mockUsePermissions } = vi.hoisted(() => ({
  invalidateQueries: vi.fn().mockResolvedValue(undefined),
  setQueryData: vi.fn(),
  api: {
    updateProfile: vi.fn().mockResolvedValue({ success: true, data: { id: 'trainer-1', name: 'Updated' } }),
  },
  mockUsePermissions: vi.fn(() => ({
    can: () => false,
    user: { id: 'user-1', tenantId: 'tenant-1', role: 'TRAINER' } as { id?: string; tenantId?: string } | null,
  })),
}));

vi.mock('@/lib/usePermissions', () => ({ usePermissions: mockUsePermissions }));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries, setQueryData }),
  useMutation: (options: { mutationFn: (variables: never) => Promise<unknown>; onSuccess?: (data: unknown) => unknown }) => ({
    mutateAsync: vi.fn(async (variables: never) => {
      const data = await options.mutationFn(variables);
      await options.onSuccess?.(data);
      return data;
    }),
    isPending: false,
  }),
}));
vi.mock('@/app/frontend_trainer/trainer_account/account_personal_profile/api/TrainerAccountPersonalProfileProfileApi', () => ({ TrainerProfileApi: api }));



describe('useTrainerProfileMutations', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('writes the successful profile response into the canonical query and invalidates it', async () => {
    const { result } = renderHook(() => useTrainerProfileMutations());
    const values = { name: 'Updated' } as never;

    await act(async () => {
      await result.current.updateProfile({ values, idempotencyKey: 'profile-1' });
    });

    expect(api.updateProfile).toHaveBeenCalledWith(values, 'profile-1');
    expect(setQueryData).toHaveBeenCalledWith(
      ['trainer_profile', 'tenant-1', 'all', 'user-1', 'profile'],
      { id: 'trainer-1', name: 'Updated' },
    );
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['trainer_profile', 'tenant-1', 'all', 'user-1', 'profile'],
    });
  });

  it('falls back to anonymous scope when session user is absent', async () => {
    mockUsePermissions.mockReturnValueOnce({ can: () => false, user: null });
    const { result } = renderHook(() => useTrainerProfileMutations());
    await act(async () => {
      await result.current.updateProfile({ values: { name: 'Updated' } as never, idempotencyKey: 'profile-anon-1' });
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['trainer_profile', 'no-tenant', 'all', 'anon', 'profile'],
    });
  });

  it('does not update the profile cache when a profile mutation rejects', async () => {
    api.updateProfile.mockRejectedValueOnce(new Error('Profile update failed'));
    const { result } = renderHook(() => useTrainerProfileMutations());
    await expect(result.current.updateProfile({ values: { name: 'Updated' } as never, idempotencyKey: 'profile-fail-1' })).rejects.toThrow('Profile update failed');
    expect(setQueryData).not.toHaveBeenCalled();
  });



});
