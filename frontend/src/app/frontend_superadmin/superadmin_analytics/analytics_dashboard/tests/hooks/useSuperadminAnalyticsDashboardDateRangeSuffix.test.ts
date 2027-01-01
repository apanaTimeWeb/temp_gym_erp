// DATA FLOW: API / URL state / module client state → useSearchParams → superadmin_analytics view components.
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { describe, expect, it, vi } from 'vitest';

import { useSuperadminAnalyticsDashboardDateRangeSuffix } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/hooks/useSuperadminAnalyticsDashboardDateRangeSuffix';

import type { ReadonlyURLSearchParams } from 'next/navigation';


vi.mock('next/navigation', () => ({
  useSearchParams: vi.fn(),
}));

vi.mock('next-intl', () => ({
  useTranslations: vi.fn(),
}));

const asSearchParams = (qs: string) => new URLSearchParams(qs) as unknown as ReadonlyURLSearchParams;
const identityTranslator = ((key: string) => key) as unknown as ReturnType<typeof useTranslations>;

describe('useSuperadminAnalyticsDashboardDateRangeSuffix', () => {
  it('returns an empty suffix for the default range', () => {
    vi.mocked(useSearchParams).mockReturnValue(asSearchParams('range=this_month'));
    vi.mocked(useTranslations).mockReturnValue(identityTranslator);
    expect(useSuperadminAnalyticsDashboardDateRangeSuffix()).toBe('');
  });

  it('returns the translated suffix for a selected non-default range', () => {
    vi.mocked(useSearchParams).mockReturnValue(asSearchParams('range=last_3_months'));
    vi.mocked(useTranslations).mockReturnValue(identityTranslator);
    expect(useSuperadminAnalyticsDashboardDateRangeSuffix()).toBe(' (ui.date_last_3_months)');
  });
});
