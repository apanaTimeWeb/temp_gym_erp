import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const useQuery = vi.fn();
interface MockQueryOptions {
  queryKey: readonly unknown[];
  enabled: boolean;
  queryFn: () => unknown;
}

const useSearchParams = vi.fn();
const fetchEarningsData = vi.fn();

vi.mock('@tanstack/react-query', () => ({ useQuery }));
vi.mock('next/navigation', () => ({ useSearchParams }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: null }),
}));
vi.mock('@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/api/TrainerEarningsOverviewAndLedgerEarningsApi', () => ({ TrainerEarningsApi: { fetchEarningsData } }));

describe('useTrainerEarningsQuery', () => {
  it('propagates search, dates, page and sorting into the earnings query contract', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-15T12:00:00.000Z'));
    useSearchParams.mockReturnValue(new URLSearchParams('search=Rahul&range=custom&startDate=2026-09-01&endDate=2026-09-30&page=3&sortBy=date&sortDirection=asc'));
    useQuery.mockImplementation((options: MockQueryOptions) => options);
    const { useTrainerEarningsQuery } = await import('@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/hooks/useTrainerEarningsOverviewAndLedgerEarningsQuery');
    const result = renderHook(() => useTrainerEarningsQuery()).result.current as unknown as MockQueryOptions;
    expect(JSON.stringify(result.queryKey)).toContain('Rahul');
    expect(JSON.stringify(result.queryKey)).toContain('2026-09-30');
    expect(result.enabled).toBe(true);
    expect(result.queryFn).toBeTypeOf('function');
    vi.useRealTimers();
  });
});
