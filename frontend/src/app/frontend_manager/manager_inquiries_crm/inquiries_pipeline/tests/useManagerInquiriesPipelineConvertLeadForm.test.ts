import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineConvertLeadForm';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function QueryWrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  };
};




describe('useManagerInquiriesPipelineConvertLeadForm co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerInquiriesPipelineConvertLeadForm).toBe('function');
  });

  it('can initialize its public hook contract without executing a real backend request', () => {
    const hook = moduleUnderTest.useManagerInquiriesPipelineConvertLeadForm as (...args: never[]) => unknown;
    const { result } = renderHook(() => hook(), { wrapper: createWrapper() });
    expect(result.current).toBeDefined();
  });

  it('uses exact ISO-4217 currency divisor for minor/major single-conversion boundary (P2-F57 BUG-0411)', () => {
    expect(moduleUnderTest.getInquiryCurrencyDivisor('INR')).toBe(100);
    expect(moduleUnderTest.getInquiryCurrencyDivisor('USD')).toBe(100);
    expect(moduleUnderTest.getInquiryCurrencyDivisor('JPY')).toBe(1);
    expect(moduleUnderTest.getInquiryCurrencyDivisor('BHD')).toBe(1000);
    expect(300000 / moduleUnderTest.getInquiryCurrencyDivisor('INR')).toBe(3000);
    expect(Math.round(1200 * moduleUnderTest.getInquiryCurrencyDivisor('INR'))).toBe(120000);
  });
});
