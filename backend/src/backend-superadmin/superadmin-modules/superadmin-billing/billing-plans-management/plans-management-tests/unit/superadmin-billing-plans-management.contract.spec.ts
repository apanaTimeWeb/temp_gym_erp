// RESPONSIBILITY: Contract tests validating DTO boundaries, auth rejection, idempotency replay headers, and 8-state envelopes.
// FLOW: Jest --runInBand -> class-validator + controllers + PLANS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { SuperadminPlanCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-create.dto';
import { SuperadminPlansListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-list-query.dto';
import { SuperadminPlanUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';
import { PLANS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-tests/fixtures/superadmin-billing-plans-management.mock-scenarios';
import { createPlansTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-tests/harness/superadmin-billing-plans-management.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '33333333-3333-4333-8333-333333333333',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555555',
  permVersion: 1,
};

describe('billing-plans-management contract & DTO verification', () => {
  it('validates list query DTO and rejects unsupported sort fields or oversized limits', async () => {
    const valid = plainToInstance(SuperadminPlansListQueryDto, {
      status: 'archived',
      sortBy: 'priceMonthly',
      order: 'DESC',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.status).toBe('ARCHIVED');
    expect(valid.order).toBe('desc');

    const bad = plainToInstance(SuperadminPlansListQueryDto, {
      sortBy: 'drop_table',
      limit: 500,
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(2);
  });

  it('validates create DTO minor-unit integers and rejects negative prices or empty features', async () => {
    const valid = plainToInstance(SuperadminPlanCreateDto, {
      name: '  Starter  ',
      priceMonthly: 499900,
      priceAnnual: 4999000,
      setupFee: 0,
      currency: 'inr',
      maxMembers: 100,
      maxStaff: 5,
      features: [' Core App '],
      isPublic: true,
      trialDays: 14,
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.name).toBe('Starter');
    expect(valid.currency).toBe('INR');
    expect(valid.features).toEqual(['Core App']);

    const bad = plainToInstance(SuperadminPlanCreateDto, {
      name: '',
      priceMonthly: -10,
      priceAnnual: 1.5,
      setupFee: 0,
      currency: 'US',
      maxMembers: 0,
      maxStaff: 0,
      features: [],
      isPublic: true,
      trialDays: 14,
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(6);
  });

  it('rejects unauthenticated access and sets X-Cache header on idempotency replay', async () => {
    const h = createPlansTestHarness();
    await expect(
      h.queryController.listPlans(undefined, { page: 1, limit: 10, sortBy: 'name', order: 'asc' }),
    ).rejects.toThrow(SuperadminPlanUnauthenticatedException);
    await expect(h.queryController.getBusinessControls(undefined)).rejects.toThrow(
      SuperadminPlanUnauthenticatedException,
    );
    await expect(
      h.commandController.deletePlan(
        undefined,
        '11111111-1111-4111-8111-111111111121',
        undefined,
        undefined,
        {} as Response,
      ),
    ).rejects.toThrow(SuperadminPlanUnauthenticatedException);

    const status = jest.fn();
    const setHeader = jest.fn();
    h.idempotency.executeOnce.mockResolvedValueOnce({
      replayed: true,
      statusCode: HttpStatus.OK,
      body: {
        success: true,
        message: 'Subscription plan deleted.',
        data: null,
        requestId: '00000000-0000-4000-8000-000000000999',
      },
    });
    const res = await h.commandController.deletePlan(
      ACTOR,
      '11111111-1111-4111-8111-111111111121',
      '66666666-6666-4666-8666-666666666666',
      undefined,
      { status, setHeader } as unknown as Response,
    );
    expect(res.data).toBeNull();
    expect(status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );
  });

  it('maintains canonical 8-state offline mock scenario envelopes', () => {
    expect(PLANS_MOCK_SCENARIOS.success.success).toBe(true);
    expect(PLANS_MOCK_SCENARIOS.empty.data).toEqual([]);
    expect(PLANS_MOCK_SCENARIOS.validationError.validationErrors[0]?.field).toBe('priceMonthly');
    expect(PLANS_MOCK_SCENARIOS.conflictActiveTenants.statusCode).toBe(HttpStatus.CONFLICT);
    expect(PLANS_MOCK_SCENARIOS.notFound.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(PLANS_MOCK_SCENARIOS.serverError.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });
});
