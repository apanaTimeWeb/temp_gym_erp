import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.query_keys';
import SuperadminSystemOpsCacheManagementRedisTelemetry from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementRedisTelemetry';
import SuperadminSystemOpsCacheManagementRedisTelemetrySection from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementRedisTelemetrySection';
import SuperadminSystemOpsCacheManagementError from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/error';
import hiMessages from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/locales/superadmin_system_ops_cache_management_hi.json';
import { sanitizeSuperadminCacheManagementMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/utils/SuperadminSystemOpsCacheManagementFeedback';

function renderHi(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <NextIntlClientProvider locale="hi" messages={hiMessages}>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('B33 cache management safety, telemetry, and HI localization checks', () => {
  it('renders localized HI labels on Redis telemetry progressbars', () => {
    renderHi(
      <SuperadminSystemOpsCacheManagementRedisTelemetry
        telemetry={{ memoryUsagePercent: 62, hitRatioPercent: 94, totalKeysCached: 1200, uptimeHours: 48 }}
      />,
    );
    expect(screen.getByRole('progressbar', { name: 'Redis मेमोरी' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'कैश हिट अनुपात' })).toBeInTheDocument();
  });

  it('logs sanitized route error metadata without exposing raw Error instance', () => {
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    const syntheticError = Object.assign(new Error('SECRET SQL LEAK'), { digest: 'cache-digest-1' });

    renderHi(<SuperadminSystemOpsCacheManagementError error={syntheticError} reset={vi.fn()} />);

    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin cache management route error boundary triggered',
      { name: 'Error', digest: 'cache-digest-1' },
    );
    loggerSpy.mockRestore();
  });

  it('masks 5xx and SQL/ORM errors and scopes query keys per actor/tenant', () => {
    const fallback = 'Safe cache fallback';
    expect(sanitizeSuperadminCacheManagementMessage('Boom', StatusCodes.INTERNAL_SERVER_ERROR, fallback)).toBe(fallback);
    expect(sanitizeSuperadminCacheManagementMessage('SELECT * FROM redis_keys', StatusCodes.BAD_REQUEST, fallback)).toBe(fallback);
    expect(sanitizeSuperadminCacheManagementMessage('Cache flush window is locked.', StatusCodes.CONFLICT, fallback)).toBe('Cache flush window is locked.');

    const keyA = SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.scopedRedis({ tenantId: 't1', userId: 'u1', role: 'superadmin' });
    const keyB = SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.scopedRedis({ tenantId: 't2', userId: 'u1', role: 'superadmin' });
    expect(keyA).not.toEqual(keyB);
  });

  it('displays localized disconnected status banner when Redis status is DISCONNECTED', () => {
    renderHi(
      <SuperadminSystemOpsCacheManagementRedisTelemetrySection
        isPending={false}
        isError={false}
        telemetry={{
          status: 'DISCONNECTED',
          memoryUsagePercent: 0,
          hitRatioPercent: 0,
          totalKeysCached: 0,
          uptimeHours: 0,
        }}
        onRetry={vi.fn()}
      />,
    );
    expect(
      screen.getByTestId('superadmin_system_ops_cache_management-redis-disconnected-banner'),
    ).toHaveTextContent('Redis टेलीमेट्री अभी उपलब्ध नहीं है।');
  });
});
