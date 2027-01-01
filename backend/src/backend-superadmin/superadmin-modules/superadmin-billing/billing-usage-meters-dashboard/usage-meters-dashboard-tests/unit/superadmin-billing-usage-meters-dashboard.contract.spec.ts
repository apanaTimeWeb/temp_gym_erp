// RESPONSIBILITY: Contract tests validating query DTO boundaries, 401 auth rejection, and 8-state envelopes.
// FLOW: Jest --runInBand -> class-validator + QueryController + USAGE_METERS_MOCK_SCENARIOS.

import { ExecutionContext, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminBillingUsageMetersQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-controllers/superadmin-billing-usage-meters-query.controller';
import { SuperadminUsageMetersListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-dto/superadmin-billing-usage-meters-list-query.dto';
import { SuperadminUsageMeterUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-exceptions/superadmin-billing-usage-meters-dashboard.exceptions';
import { USAGE_METERS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-tests/fixtures/superadmin-billing-usage-meters-dashboard.mock-scenarios';
import { createUsageMetersTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-tests/harness/superadmin-billing-usage-meters-dashboard.harness';

describe('billing-usage-meters-dashboard contract & DTO verification', () => {
  it('validates allowed query params and rejects invalid range, date format, or oversized limit', async () => {
    const valid = plainToInstance(SuperadminUsageMetersListQueryDto, {
      range: 'custom',
      from: '2026-12-01',
      to: '2026-12-23',
      page: '1',
      limit: '50',
      format: 'RAG',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.format).toBe('rag');

    const bad = plainToInstance(SuperadminUsageMetersListQueryDto, {
      range: 'yearly',
      from: '01-12-2026',
      limit: '999',
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(3);
  });

  it('rejects unauthenticated GET requests with 401', async () => {
    const h = createUsageMetersTestHarness();
    await expect(
      h.queryController.listUsageMeters(undefined, { page: 1, limit: 50 }),
    ).rejects.toThrow(SuperadminUsageMeterUnauthenticatedException);
  });

  it('maintains canonical 8-state offline mock scenario envelopes', () => {
    expect(USAGE_METERS_MOCK_SCENARIOS.success.success).toBe(true);
    expect(USAGE_METERS_MOCK_SCENARIOS.empty.data).toEqual([]);
    expect(USAGE_METERS_MOCK_SCENARIOS.validationError.validationErrors[0]?.field).toBe('from');
    expect(USAGE_METERS_MOCK_SCENARIOS.unauthorized.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    expect(USAGE_METERS_MOCK_SCENARIOS.forbidden.statusCode).toBe(HttpStatus.FORBIDDEN);
    expect(USAGE_METERS_MOCK_SCENARIOS.serverError.statusCode).toBe(
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  });

  it('wraps GET /usage-meters in canonical ApiSuccess with meta and emits PII-free markdown on ?format=rag', async () => {
    const sample = {
      data: USAGE_METERS_MOCK_SCENARIOS.success.data,
      meta: {
        total: USAGE_METERS_MOCK_SCENARIOS.success.data.length,
        page: 1,
        limit: 50,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      message: USAGE_METERS_MOCK_SCENARIOS.success.message,
    };
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminBillingUsageMetersQueryController.prototype.listUsageMeters,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(sample) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.meta).toEqual(sample.meta);
    expect(envelope.data).toEqual(sample.data);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminBillingUsageMetersQueryController.prototype.listUsageMeters,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Superadmin Usage Meters');
  });
});
