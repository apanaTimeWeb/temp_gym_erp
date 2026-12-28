// RESPONSIBILITY: Unit & contract tests for gyms-detail live mapping, auth denial, 404 handling, DTO validation, and RAG redaction (Rule 101).
// FLOW: Isolated harness -> SuperadminGymsDetailQueryController & OrchestratorService.

import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminGymsDetailQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-controllers/superadmin-gyms-detail-query.controller';
import { SuperadminGymDetailQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-dto/superadmin-gyms-detail-query.dto';
import {
  SuperadminGymDetailNotFoundException,
  SuperadminGymDetailUnauthenticatedException,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-exceptions/superadmin-gyms-detail.exceptions';
import { mapSuperadminGymDetailToRag } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-mappers/superadmin-gyms-detail-rag.mapper';
import { SuperadminGymsDetailOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-services/superadmin-gyms-detail-orchestrator.service';
import { createGymsDetailTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-tests/harness/gyms-detail.harness';
import { buildGymDetailRowSeed } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-tests/harness/gyms-detail.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { ExecutionContext } from '@nestjs/common';

const ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444441901',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555551909',
  permVersion: 1,
};

describe('SuperadminGymsDetailOrchestratorService', () => {
  it('maps live MASTER_DB bundle into SuperadminGymDetailPayload and strips PII from RAG markdown', async () => {
    const seed = buildGymDetailRowSeed();
    const moduleRef = await createGymsDetailTestHarness({
      readRepo: { fetchGymOverviewRows: jest.fn().mockResolvedValue(seed) },
    });
    const service = moduleRef.get(SuperadminGymsDetailOrchestratorService);

    const overview = await service.getBusinessOverview(seed.gym!.id);
    expect(overview.gymId).toBe(seed.gym!.id);
    expect(overview.status).toBe('ACTIVE');
    expect(overview.tabs).toHaveLength(7);
    expect(overview.activity).toHaveLength(1);
    expect(overview.subscription.plan).toBe('Pro Monthly');
    expect(overview.billing.failedPayments).toBe(1);
    expect(overview.billing.discount).toBe('APPLIED');
    expect(overview.support.openTickets).toBe(1);
    expect(overview.support.averageResponseHours).toBe(6.5);
    expect(overview.usage).toEqual([
      { label: 'Active Members', used: 150, limit: 300, percent: 50 },
      { label: 'Staff Accounts', used: 4, limit: 10, percent: 40 },
    ]);
    // ACTIVE base(60) + payment(20 - 10 = 10) + tickets(20 - 5 = 15) = 85
    expect(overview.health.score).toBe(85);

    const md = mapSuperadminGymDetailToRag(overview);
    expect(md).toContain('Health Score: 85');
    expect(md).not.toContain('owner@irontemple.in');
    expect(md).not.toContain('9876543210');
    expect(md).not.toContain('Aarav Mehta');
  });

  it('throws 404 when gym record does not exist and 401 when unauthenticated', async () => {
    const moduleRef = await createGymsDetailTestHarness({
      readRepo: {
        fetchGymOverviewRows: jest.fn().mockResolvedValue({
          gym: null,
          activities: [],
          subscription: null,
          billing: { failed_payments: 0, has_discount: false, next_due_at: null },
          usageMeters: [],
          support: { open_tickets: 0, avg_response_hours: '0' },
        }),
      },
    });
    const service = moduleRef.get(SuperadminGymsDetailOrchestratorService);
    const controller = moduleRef.get(SuperadminGymsDetailQueryController);

    await expect(
      controller.getBusinessOverview(undefined, { gymId: '550e8400-e29b-41d4-a716-446655440999' }),
    ).rejects.toThrow(SuperadminGymDetailUnauthenticatedException);
    await expect(
      service.getBusinessOverview('550e8400-e29b-41d4-a716-446655440999'),
    ).rejects.toThrow(SuperadminGymDetailNotFoundException);

    const badDto = plainToInstance(SuperadminGymDetailQueryDto, {
      gymId: 'not-a-uuid',
      format: 'xml',
    });
    expect((await validate(badDto)).length).toBeGreaterThanOrEqual(2);

    const okDto = plainToInstance(SuperadminGymDetailQueryDto, {
      gymId: '99000000-0000-4000-8000-000000001911',
      format: 'rag',
    });
    expect(await validate(okDto)).toHaveLength(0);
    await expect(controller.getBusinessOverview(ACTOR, okDto)).rejects.toThrow(
      SuperadminGymDetailNotFoundException,
    );
  });

  it('wraps GET /business-overview in canonical ApiSuccess and emits PII-free markdown on ?format=rag', async () => {
    const seed = buildGymDetailRowSeed();
    const moduleRef = await createGymsDetailTestHarness({
      readRepo: { fetchGymOverviewRows: jest.fn().mockResolvedValue(seed) },
    });
    const service = moduleRef.get(SuperadminGymsDetailOrchestratorService);
    const sample = await service.getBusinessOverview(seed.gym!.id);

    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminGymsDetailQueryController.prototype.getBusinessOverview,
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
      getHandler: () => SuperadminGymsDetailQueryController.prototype.getBusinessOverview,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(String(ragOutput)).not.toContain('owner@irontemple.in');
    expect(String(ragOutput)).not.toContain('9876543210');
    expect(String(ragOutput)).not.toContain('Aarav Mehta');
  });
});
