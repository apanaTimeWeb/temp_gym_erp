import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { gymsApi } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/api/superadmin_gyms_directory.api';
import { useSuperadminGymsDirectoryAddGymFormSubmit } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/hooks/useSuperadminGymsDirectoryAddGymFormSubmit';

import type { ReactNode } from 'react';



const confirm = vi.fn().mockResolvedValue(true);
const push = vi.fn();
vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({ useConfirm: () => ({ confirm }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/app/frontend_superadmin/superadmin_gyms/gyms_directory/api/superadmin_gyms_directory.api', () => ({ gymsApi: { createGym: vi.fn() } }));

describe('useSuperadminGymsDirectoryAddGymFormSubmit', () => {
  it('requires confirmation and creates the gym through POST /superadmin/gyms with whitelisted DTO fields including temporaryPassword (BUG-0332, BUG-0333)', async () => {
    confirm.mockResolvedValue(true);
    vi.mocked(gymsApi.createGym).mockResolvedValue({ success: true, message: 'Created', data: { id: 'gym-1', name: 'Gym Alpha' }, requestId: 'test-request-id' } as unknown as Awaited<ReturnType<typeof gymsApi.createGym>>);
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminGymsDirectoryAddGymFormSubmit(vi.fn()), { wrapper });
    const form = { gymName: 'Gym Alpha', ownerName: 'Owner', adminEmail: 'owner@example.com', phone: '9876543210', plan: 'pro', temporaryPassword: 'Password!123' } as unknown as Parameters<typeof result.current.onSubmit>[0];
    await act(async () => { await result.current.onSubmit(form); });
    await waitFor(() => expect(gymsApi.createGym).toHaveBeenCalledTimes(1));
    const [payload] = vi.mocked(gymsApi.createGym).mock.calls[0];
    expect(payload).toEqual({ gymName: 'Gym Alpha', ownerName: 'Owner', adminEmail: 'owner@example.com', phone: '9876543210', planId: 'pro', temporaryPassword: 'Password!123' });
    expect(payload).not.toHaveProperty('plan');
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalled();
  });
});
