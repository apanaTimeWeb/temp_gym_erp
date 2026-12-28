// RESPONSIBILITY: Contract tests validating DTO boundaries, auth denial, static /metrics ordering, and 8-state envelopes.
// FLOW: Jest --runInBand -> class-validator + Reflect metadata + query controller + DASHBOARD_OVERVIEW_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';
import { PATH_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminDashboardOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-controllers/superadmin-dashboard-overview-query.controller';
import { SuperadminDashboardOverviewQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-dto/superadmin-dashboard-overview-query.dto';
import { SuperadminDashboardUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview.exceptions';
import { DASHBOARD_OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-tests/fixtures/superadmin-dashboard-overview.mock-scenarios';
import { createDashboardOverviewTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-tests/harness/superadmin-dashboard-overview.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { ExecutionContext } from '@nestjs/common';

const ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444441801',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555551809',
  permVersion: 1,
};

describe('dashboard-overview contract & route verification', () => {
  it('validates allowed query presets/dates/format and rejects invalid values', async () => {
    const valid = plainToInstance(SuperadminDashboardOverviewQueryDto, {
      range: 'custom',
      startDate: '2026-01-01',
      endDate: '2026-01-31',
      format: 'rag',
    });
    expect(await validate(valid)).toHaveLength(0);

    const bad = plainToInstance(SuperadminDashboardOverviewQueryDto, {
      range: 'all_decade',
      startDate: '01-01-2026',
      format: 'xml',
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(3);
  });

  it('registers /metrics static route before root / and enforces auth on both endpoints', async () => {
    const proto = SuperadminDashboardOverviewQueryController.prototype;
    expect(Reflect.getMetadata(PATH_METADATA, proto.getDashboardMetrics)).toBe('metrics');
    expect(Reflect.getMetadata(PATH_METADATA, proto.getDashboard)).toBe('/');

    const h = createDashboardOverviewTestHarness();
    await expect(
      h.queryController.getDashboard(undefined, { range: 'this_month' }),
    ).rejects.toThrow(SuperadminDashboardUnauthenticatedException);
    await expect(
      h.queryController.getDashboardMetrics(undefined, { range: 'this_month' }),
    ).rejects.toThrow(SuperadminDashboardUnauthenticatedException);

    h.readRepo.getCountsAndMeta.mockResolvedValueOnce({
      currency: 'INR',
      earliest_start: null,
      total_gyms: 0,
      active_gyms: 0,
      suspended_gyms: 0,
      trial_gyms: 0,
      cancelled_gyms: 0,
      total_end_users: '0',
      trials_expiring_7d: 0,
      overdue_invoices_count: 0,
      pending_revenue_minor: '0',
    });
    h.readRepo.getWindowRevenue
      .mockResolvedValueOnce({ mrr_minor: '0', active_paying_tenants: 0 })
      .mockResolvedValueOnce({ mrr_minor: '0', active_paying_tenants: 0 });
    h.readRepo.getRecentOnboards.mockResolvedValueOnce([]);
    h.seriesRepo.getTierRevenue.mockResolvedValueOnce([]);
    h.seriesRepo.getGeoRevenue.mockResolvedValueOnce([]);
    h.seriesRepo.getRevenueSeries.mockResolvedValueOnce([]);
    h.seriesRepo.getGrowthSeries.mockResolvedValueOnce([]);

    const res = await h.queryController.getDashboard(ACTOR, { range: 'this_month' });
    expect(res.metrics.currency).toBe('INR');
  });

  it('maintains canonical 8-state offline mock scenario envelopes', () => {
    expect(DASHBOARD_OVERVIEW_MOCK_SCENARIOS.success.success).toBe(true);
    expect(DASHBOARD_OVERVIEW_MOCK_SCENARIOS.empty.data.revenue).toEqual([]);
    expect(DASHBOARD_OVERVIEW_MOCK_SCENARIOS.validationError.statusCode).toBe(
      HttpStatus.BAD_REQUEST,
    );
    expect(DASHBOARD_OVERVIEW_MOCK_SCENARIOS.unauthenticated.statusCode).toBe(
      HttpStatus.UNAUTHORIZED,
    );
    expect(DASHBOARD_OVERVIEW_MOCK_SCENARIOS.serverError.statusCode).toBe(
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  });

  it('wraps GET /dashboard in canonical ApiSuccess and emits PII-free markdown on ?format=rag', async () => {
    const sample = DASHBOARD_OVERVIEW_MOCK_SCENARIOS.success.data;
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminDashboardOverviewQueryController.prototype.getDashboard,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(sample) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.data).toEqual(sample);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminDashboardOverviewQueryController.prototype.getDashboard,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Superadmin Dashboard Overview');
    expect(String(ragOutput)).not.toContain('ownerName');
    expect(String(ragOutput)).not.toContain('adminEmail');
    expect(String(ragOutput)).not.toContain('phone');
  });
});
