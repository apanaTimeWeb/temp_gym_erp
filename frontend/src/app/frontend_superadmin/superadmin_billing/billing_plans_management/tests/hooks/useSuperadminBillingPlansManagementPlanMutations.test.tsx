vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en-IN' }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
  }),
}));
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { plansApi } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management.api';
import { useSuperadminBillingPlansManagementPlanMutations } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/hooks/useSuperadminBillingPlansManagementPlanMutations';

import type { ApiFailure, ApiSuccess } from '@/lib/api';
import type { CreatePlanPayload, SubscriptionPlan, UpdatePlanPayload } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/types/superadmin_billing_plans_management.types';
import type { ReactNode } from 'react';

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management.api', () => ({ plansApi: { createPlan: vi.fn(), updatePlan: vi.fn() } }));

const TEST_REQUEST_ID = '00000000-0000-4000-8000-000000000002';
const samplePlanPayload: CreatePlanPayload = {
  name: 'Starter',
  priceMonthly: 499900,
  priceAnnual: 4999000,
  maxMembers: 100,
  maxStaff: 5,
  features: ['Core App'],
  isPublic: true,
  trialDays: 14,
  setupFee: 0,
  currency: 'INR',
};
const samplePlan: SubscriptionPlan = { ...samplePlanPayload, id: 'plan-1', activeTenants: 0, isArchived: false };

describe('useSuperadminBillingPlansManagementPlanMutations', () => {
  it('creates a plan through the API and releases the mutation back to idle after success', async () => {
    const okCreate: ApiSuccess<SubscriptionPlan> = { success: true, message: 'Created', data: samplePlan, requestId: TEST_REQUEST_ID };
    vi.mocked(plansApi.createPlan).mockResolvedValue(okCreate);
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingPlansManagementPlanMutations(), { wrapper });
    await result.current.createPlan(samplePlanPayload);
    expect(plansApi.createPlan).toHaveBeenCalledWith(samplePlanPayload, expect.any(String));
    expect(result.current.isCreating).toBe(false);
  });
  it('does not treat an application-level update failure as success and reuses its idempotency key on retry', async () => {
    const deniedUpdate: ApiFailure = { success: false, message: 'Denied', data: null, errorCode: 'FORBIDDEN', statusCode: StatusCodes.FORBIDDEN, requestId: TEST_REQUEST_ID };
    const okUpdate: ApiSuccess<SubscriptionPlan> = { success: true, message: 'Updated', data: samplePlan, requestId: TEST_REQUEST_ID };
    vi.mocked(plansApi.updatePlan)
      .mockResolvedValueOnce(deniedUpdate)
      .mockResolvedValueOnce(okUpdate);
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingPlansManagementPlanMutations(), { wrapper });
    const payload: UpdatePlanPayload = { name: 'Starter' };
    const input = { id: 'plan-1', payload };
    await expect(result.current.updatePlan(input)).rejects.toThrow('Denied');
    await result.current.updatePlan(input);
    const firstKey = vi.mocked(plansApi.updatePlan).mock.calls[0]?.[2];
    const secondKey = vi.mocked(plansApi.updatePlan).mock.calls[1]?.[2];
    expect(secondKey).toBe(firstKey);
  });
});
