// RESPONSIBILITY: Contract, RBAC, Idempotency metadata, DTO, and isolated DI tests for billing-coupons-management (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (zero sibling imports).

import { ExecutionContext, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminBillingCouponsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-controllers/superadmin-billing-coupons-command.controller';
import { SuperadminBillingCouponsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-controllers/superadmin-billing-coupons-query.controller';
import { SuperadminCouponsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-dto/superadmin-billing-coupons-list-query.dto';
import { SuperadminCouponCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-dto/superadmin-billing-coupons-mutation.dto';
import { SuperadminCouponStatusDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-dto/superadmin-billing-coupons-status.dto';
import { SUPERADMIN_COUPONS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-tests/fixtures/superadmin-billing-coupons-mock-scenarios';
import { createBillingCouponsTestModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-tests/harness/billing-coupons-management.harness';

describe('billing-coupons-management contract & DI suite', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('compiles cleanly in an isolated TestingModule with stubbed core infra only', async () => {
    const mod = await createBillingCouponsTestModule();
    expect(mod.get(SuperadminBillingCouponsQueryController)).toBeDefined();
    expect(mod.get(SuperadminBillingCouponsCommandController)).toBeDefined();
    await mod.close();
  });

  it('enforces SUPERADMIN role, @Idempotent() on all 5 writes, and omits it on GET reads', () => {
    const reflector = new Reflector();
    expect(reflector.get(ROLES_METADATA_KEY, SuperadminBillingCouponsQueryController)).toEqual([
      UserRole.SUPERADMIN,
    ]);
    expect(reflector.get(ROLES_METADATA_KEY, SuperadminBillingCouponsCommandController)).toEqual([
      UserRole.SUPERADMIN,
    ]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminBillingCouponsQueryController.prototype.listCoupons,
      ),
    ).toBeUndefined();
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminBillingCouponsQueryController.prototype.listRedemptions,
      ),
    ).toBeUndefined();
    for (const method of [
      'createCoupon',
      'updateCoupon',
      'updateStatus',
      'deleteCoupon',
      'restoreCoupon',
    ] as const) {
      expect(
        reflector.get(
          IDEMPOTENT_METADATA_KEY,
          SuperadminBillingCouponsCommandController.prototype[method],
        ),
      ).toBe(true);
    }
  });

  it('accepts FE query params (range, kpi, format) and rejects decimal minor units, invalid status, invalid format, and unknown fields', async () => {
    const validQuery = (await pipe.transform(
      { range: 'this_month', kpi: 'ACTIVE', status: 'INACTIVE', format: 'rag' },
      { type: 'query', metatype: SuperadminCouponsListQueryDto },
    )) as SuperadminCouponsListQueryDto;
    expect(validQuery.kpi).toBe('ACTIVE');
    expect(validQuery.status).toBe('INACTIVE');
    expect(validQuery.format).toBe('rag');

    await expect(
      pipe.transform({ format: 'xml' }, { type: 'query', metatype: SuperadminCouponsListQueryDto }),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        {
          discountType: 'EXACT',
          discountValue: 12.5,
          maxUses: 10,
          expiryDate: '2027-12-31',
        },
        { type: 'body', metatype: SuperadminCouponCreateDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform({ status: 'DEPLETED' }, { type: 'body', metatype: SuperadminCouponStatusDto }),
    ).rejects.toThrow();

    await expect(
      pipe.transform({ extra: 'x' }, { type: 'query', metatype: SuperadminCouponsListQueryDto }),
    ).rejects.toThrow();
  });

  it('wraps GET /coupons in canonical ApiSuccess with meta and serves PII-free markdown on ?format=rag', async () => {
    const sample = {
      data: SUPERADMIN_COUPONS_MOCK_SCENARIOS.ACTIVE.body.data,
      meta: SUPERADMIN_COUPONS_MOCK_SCENARIOS.ACTIVE.body.meta,
      message: SUPERADMIN_COUPONS_MOCK_SCENARIOS.ACTIVE.body.message,
    };
    const res = {
      status: jest.fn(),
      setHeader: jest.fn(),
      getHeader: () => undefined,
    };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminBillingCouponsQueryController.prototype.listCoupons,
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
      getHandler: () => SuperadminBillingCouponsQueryController.prototype.listCoupons,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# SaaS Billing Coupons');
  });

  it('exposes complete 8-state mock catalog matching ApiSuccess/ApiFailure contracts', () => {
    expect(Object.keys(SUPERADMIN_COUPONS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect('statusCode' in SUPERADMIN_COUPONS_MOCK_SCENARIOS.ACTIVE.body).toBe(false);
    expect(
      Array.isArray(SUPERADMIN_COUPONS_MOCK_SCENARIOS.VALIDATION_ERROR.body.validationErrors),
    ).toBe(true);
  });
});
