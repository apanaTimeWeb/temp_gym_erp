import React from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import enMessages from '@/app/frontend_manager/manager_communications/communications_churn_recovery/locales/manager_communications_campaigns_en.json';
import * as moduleUnderTest from '@/app/frontend_manager/manager_communications/communications_churn_recovery/hooks/useManagerCommunicationsChurnRecoveryMutations';

const { mutationConfigs } = vi.hoisted(() => ({ mutationConfigs: [] as unknown[] }));

vi.mock('@tanstack/react-query', () => ({
  useMutation: vi.fn((config: unknown) => {
    mutationConfigs.push(config);
    return { mutate: vi.fn(), reset: vi.fn(), isPending: false, isSuccess: false, isError: false, error: null };
  }),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn(), setQueryData: vi.fn(), getQueryData: vi.fn() })),
}));

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(NextIntlClientProvider, { locale: 'en', messages: enMessages }, children);

describe('useManagerCommunicationsCampaignsChurnRecoveryMutations co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerCommunicationsCampaignsChurnRecoveryMutations).toBe('function');
  });

  it('registers mutation config and exposes clearSubmitError and submitError', () => {
    const { result } = renderHook(
      () => moduleUnderTest.useManagerCommunicationsCampaignsChurnRecoveryMutations(vi.fn(), { tenantId: 't-1', userId: 'u-1' }),
      { wrapper },
    );
    expect(mutationConfigs.length).toBeGreaterThan(0);
    expect(result.current.submitError).toBeNull();
    expect(typeof result.current.clearSubmitError).toBe('function');
  });
});
