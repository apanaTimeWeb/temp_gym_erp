import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { FormEvent } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';

import enMessages from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/locales/superadmin_gyms_directory_en.json';
import { useSuperadminGymsDirectoryProvisionForm } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/hooks/useSuperadminGymsDirectoryProvisionForm';

const createTenantMock = vi.fn();
const checkEmailExistsMock = vi.fn();
const unsavedGuardMock = vi.fn();

vi.mock('@/app/frontend_superadmin/superadmin_gyms/gyms_directory/services/SuperadminGymsDirectoryTenantService', () => ({
  tenantService: {
    createTenant: (...args: unknown[]) => createTenantMock(...args),
    checkEmailExists: (...args: unknown[]) => checkEmailExistsMock(...args),
  },
}));

vi.mock('@/app/frontend_superadmin/superadmin_gyms/gyms_directory/hooks/useSuperadminGymsDirectoryUnsavedChangesGuard', () => ({
  useSuperadminGymsDirectoryUnsavedChangesGuard: (...args: unknown[]) => unsavedGuardMock(...args),
}));

vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

function wrapper({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider locale="en" messages={enMessages}>
      {children}
    </NextIntlClientProvider>
  );
}

function populateValidForm(result: { current: ReturnType<typeof useSuperadminGymsDirectoryProvisionForm> }) {
  act(() => {
    result.current.setGymName('Titan Strength Club');
    result.current.setOwnerName('Alex Mercer');
    result.current.setAdminEmail('owner@titanstrength.example');
    result.current.setPhone('+91 9876543210');
    result.current.setTemporaryPassword('StrongPass!23');
    result.current.setPlanId('plan-pro');
  });
}

describe('useSuperadminGymsDirectoryProvisionForm (Gate 10 regressions)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not invoke unbacked checkEmailExists and does not expose clipboard copy', () => {
    const { result } = renderHook(() => useSuperadminGymsDirectoryProvisionForm(), { wrapper });
    act(() => {
      result.current.setAdminEmail('valid.owner@example.com');
    });
    expect(checkEmailExistsMock).not.toHaveBeenCalled();
    expect('handleCopyPassword' in result.current).toBe(false);
    expect('copiedPassword' in result.current).toBe(false);
  });

  it('activates the feature unsaved-changes guard when form is dirty', () => {
    const { result } = renderHook(() => useSuperadminGymsDirectoryProvisionForm(), { wrapper });
    expect(unsavedGuardMock).toHaveBeenLastCalledWith(false, expect.any(String));
    act(() => {
      result.current.setGymName('Iron Club');
    });
    expect(unsavedGuardMock).toHaveBeenLastCalledWith(true, expect.any(String));
  });

  it('reuses the same Idempotency-Key across retry and rotates after success', async () => {
    createTenantMock
      .mockRejectedValueOnce(new Error('Network blip'))
      .mockResolvedValueOnce({ id: 'gym-1' })
      .mockResolvedValueOnce({ id: 'gym-2' });

    const { result } = renderHook(() => useSuperadminGymsDirectoryProvisionForm(), { wrapper });
    populateValidForm(result);
    const event = { preventDefault: vi.fn() } as unknown as FormEvent;

    await act(async () => {
      await result.current.handleProvision(event);
    });
    const firstKey = createTenantMock.mock.calls[0]?.[2];
    expect(typeof firstKey).toBe('string');
    expect(firstKey).toMatch(/^[0-9a-f-]{36}$/i);

    await act(async () => {
      await result.current.handleProvision(event);
    });
    const retryKey = createTenantMock.mock.calls[1]?.[2];
    expect(retryKey).toBe(firstKey);

    await act(async () => {
      await result.current.handleProvision(event);
    });
    const freshKey = createTenantMock.mock.calls[2]?.[2];
    expect(freshKey).toMatch(/^[0-9a-f-]{36}$/i);
    expect(freshKey).not.toBe(firstKey);
  });
});
