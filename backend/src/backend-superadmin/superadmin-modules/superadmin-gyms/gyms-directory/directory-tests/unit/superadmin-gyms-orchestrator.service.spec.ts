// RESPONSIBILITY: Unit tests for gyms-directory covering PII encryption, duplicates, 23505 race, plans, email outbox, auth 401, mapper parity, Rule 39 transitions, and RAG escaping (Rule 101).
// FLOW: Isolated harness -> Controllers / Orchestrator / Mappers -> verifies directory invariants.

import 'reflect-metadata';

import { HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import {
  GymAccessStatus,
  GymSubscriptionState,
  SUPERADMIN_GYMS_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';
import { SuperadminGymsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-controllers/superadmin-gyms-command.controller';
import { SuperadminGymsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-controllers/superadmin-gyms-query.controller';
import {
  SuperadminGymDuplicateException,
  SuperadminGymInvalidTransitionException,
  SuperadminGymUnauthenticatedException,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-exceptions/superadmin-gyms-directory.exceptions';
import { mapSuperadminGymsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym-rag.mapper';
import { SuperadminGymMapper } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym.mapper';
import { SuperadminGymsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-orchestrator.service';
import { createGymsDirectoryTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-tests/harness/gyms-directory.harness';
import { buildGymDomainSeed } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-tests/harness/gyms-directory.seed';

import type { ExecutionContext } from '@nestjs/common';

describe('SuperadminGymsOrchestratorService', () => {
  it('encrypts Aadhaar PII, writes lifecycle event + outbox, and returns 201 envelope without ciphertext', async () => {
    const encrypt = jest.fn().mockReturnValue('v1:iv:tag:cipher');
    const createGym = jest.fn().mockResolvedValue(buildGymDomainSeed());
    const provisionOnboardingSubscriptionAndInvoice = jest.fn().mockResolvedValue({
      subscriptionId: 'sub-1',
      invoiceId: null,
      invoiceNumber: null,
      planName: 'TRIAL',
    });
    const appendLifecycleEvent = jest.fn().mockResolvedValue(undefined);
    const recordEventAndAudit = jest.fn().mockResolvedValue(undefined);

    const moduleRef = await createGymsDirectoryTestHarness({
      readRepo: { existsByUniqueIdentifiers: jest.fn().mockResolvedValue(false) },
      writeRepo: { createGym, provisionOnboardingSubscriptionAndInvoice, appendLifecycleEvent, recordEventAndAudit },
      encryption: { encrypt },
    });
    const service = moduleRef.get(SuperadminGymsOrchestratorService);

    const result = await service.createGym(
      {
        gymName: 'Iron Temple',
        ownerName: 'Aarav Mehta',
        adminEmail: 'OWNER@IronTemple.IN',
        phone: '9876543210',
        aadharNumber: '123456789012',
      },
      '550e8400-e29b-41d4-a716-446655440501',
    );

    expect(result.statusCode).toBe(HttpStatus.CREATED);
    expect(encrypt).toHaveBeenCalledWith('123456789012');
    expect(createGym).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        dbName: 'tenant_iron_temple',
        aadhaarEncrypted: 'v1:iv:tag:cipher',
        ownerEmail: 'owner@irontemple.in',
      }),
    );
    expect(appendLifecycleEvent).toHaveBeenCalledTimes(1);
    expect(recordEventAndAudit).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(result.body.data)).not.toContain('v1:iv:tag:cipher');
  });

  it('rejects duplicate slug/db_name with 409 Conflict and maps race PG 23505 to 409', async () => {
    const dupRef = await createGymsDirectoryTestHarness({
      readRepo: { existsByUniqueIdentifiers: jest.fn().mockResolvedValue(true) },
      writeRepo: {},
    });
    await expect(
      dupRef.get(SuperadminGymsOrchestratorService).createGym(
        {
          gymName: 'Iron Temple',
          ownerName: 'Aarav',
          adminEmail: 'a@b.com',
          phone: '9876543210',
        },
        '550e8400-e29b-41d4-a716-446655440502',
      ),
    ).rejects.toThrow(SuperadminGymDuplicateException);

    const raceRef = await createGymsDirectoryTestHarness({
      readRepo: { existsByUniqueIdentifiers: jest.fn().mockResolvedValue(false) },
      writeRepo: {
        createGym: jest.fn().mockRejectedValue({ driverError: { code: '23505' } }),
      },
    });
    await expect(
      raceRef.get(SuperadminGymsOrchestratorService).createGym(
        {
          gymName: 'Iron Temple',
          ownerName: 'Aarav',
          adminEmail: 'a@b.com',
          phone: '9876543210',
        },
        '550e8400-e29b-41d4-a716-446655440503',
      ),
    ).rejects.toThrow(SuperadminGymDuplicateException);
  });

  it('lists active SaaS plans, queues owner email without body PII, and maps combined status/delete', async () => {
    const seed = buildGymDomainSeed();
    const updateGymFields = jest.fn().mockResolvedValue(seed);
    const appendLifecycleEvent = jest.fn().mockResolvedValue(undefined);
    const recordEventAndAudit = jest.fn().mockResolvedValue(undefined);
    const softDeleteGym = jest.fn().mockResolvedValue(true);

    const moduleRef = await createGymsDirectoryTestHarness({
      readRepo: {
        listPlans: jest
          .fn()
          .mockResolvedValue([
            { id: 'plan-1', name: 'Pro', priceMonthly: 100000, currency: 'INR' },
          ]),
        findActiveById: jest.fn().mockResolvedValue(seed),
      },
      writeRepo: { updateGymFields, appendLifecycleEvent, recordEventAndAudit, softDeleteGym },
    });
    const service = moduleRef.get(SuperadminGymsOrchestratorService);

    const plans = await service.listPlans();
    expect(plans).toEqual([{ id: 'plan-1', name: 'Pro', priceMonthly: 100000, currency: 'INR' }]);

    await service.updateStatus(seed.id, { status: 'SUSPENDED', reason: 'Payment overdue' });
    expect(updateGymFields).toHaveBeenCalledWith(expect.any(Object), seed.id, {
      accessStatus: GymAccessStatus.INACTIVE,
    });

    const emailRes = await service.emailGymOwner(
      seed.id,
      { subject: 'Invoice Alert', message: 'Sensitive body text' },
      '550e8400-e29b-41d4-a716-446655440504',
    );
    expect(emailRes.statusCode).toBe(HttpStatus.OK);
    expect(emailRes.body.data).toEqual({});
    expect(recordEventAndAudit).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        eventName: SUPERADMIN_GYMS_EVENTS.OWNER_EMAIL_REQUESTED,
        payload: expect.objectContaining({
          status: 'QUEUED',
          subjectLength: 13,
          messageLength: 19,
        }),
      }),
    );
    expect(JSON.stringify(recordEventAndAudit.mock.calls)).not.toContain('Sensitive body text');

    const delRes = await service.deleteGym(seed.id);
    expect(delRes).toEqual({});
    expect(softDeleteGym).toHaveBeenCalledWith(expect.any(Object), seed.id);

    await expect(service.updateStatus(seed.id, {})).rejects.toThrow();
    const raceDelRef = await createGymsDirectoryTestHarness({
      readRepo: { findActiveById: jest.fn().mockResolvedValue(seed) },
      writeRepo: {
        softDeleteGym: jest.fn().mockResolvedValue(false),
        appendLifecycleEvent,
        recordEventAndAudit,
      },
    });
    const callsBefore = appendLifecycleEvent.mock.calls.length;
    await expect(
      raceDelRef.get(SuperadminGymsOrchestratorService).deleteGym(seed.id),
    ).rejects.toThrow();
    expect(appendLifecycleEvent.mock.calls.length).toBe(callsBefore);
  });

  it('enforces Rule 39 provisioning state machine transitions, invalid jumps, and CAS conflict (BUG-0334)', async () => {
    const seed = buildGymDomainSeed(TenantDbLifecycleStatus.REQUESTED);
    const transitionProvisioningStatusCas = jest
      .fn()
      .mockResolvedValueOnce(buildGymDomainSeed(TenantDbLifecycleStatus.PROVISIONING))
      .mockResolvedValueOnce(null);
    const appendLifecycleEvent = jest.fn().mockResolvedValue(undefined);
    const moduleRef = await createGymsDirectoryTestHarness({
      readRepo: { findActiveById: jest.fn().mockResolvedValue(seed) },
      writeRepo: {
        transitionProvisioningStatusCas,
        appendLifecycleEvent,
        recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
      },
    });
    const service = moduleRef.get(SuperadminGymsOrchestratorService);

    await expect(
      service.transitionProvisioning({
        gymId: seed.id,
        targetStatus: TenantDbLifecycleStatus.ACTIVE,
      }),
    ).rejects.toThrow(SuperadminGymInvalidTransitionException);

    const ok = await service.transitionProvisioning({
      gymId: seed.id,
      targetStatus: TenantDbLifecycleStatus.PROVISIONING,
    });
    expect(ok.provisioningStatus).toBe(TenantDbLifecycleStatus.PROVISIONING);

    await expect(
      service.transitionProvisioning({
        gymId: seed.id,
        targetStatus: TenantDbLifecycleStatus.PROVISIONING,
      }),
    ).rejects.toThrow(SuperadminGymInvalidTransitionException);
    expect(appendLifecycleEvent).toHaveBeenCalledTimes(1);
  });

  it('omits null optional strings, emits gstin alias, escapes RAG output, and guards 401 + static /plans ordering', async () => {
    const wire = SuperadminGymMapper.toWire(buildGymDomainSeed());
    expect('address' in wire).toBe(false);
    expect('postalCode' in wire).toBe(false);
    expect('gstNumber' in wire).toBe(false);
    expect('gstin' in wire).toBe(false);

    const withGstDomain = buildGymDomainSeed();
    Object.defineProperty(withGstDomain, 'gstNumber', { value: '29ABCDE1234F1Z5' });
    const withGst = SuperadminGymMapper.toWire(withGstDomain);
    expect(withGst.gstNumber).toBe('29ABCDE1234F1Z5');
    expect(withGst.gstin).toBe('29ABCDE1234F1Z5');

    const md = mapSuperadminGymsToRag({
      gymName: 'Iron | Temple\nLine2',
      code: 'GYM-01',
      status: GymSubscriptionState.TRIAL,
      provisioningStatus: TenantDbLifecycleStatus.REQUESTED,
      plan: 'TRIAL',
      memberCount: 120,
      ownerEmail: 'secret@example.com',
      phone: '9876543210',
    });
    expect(md).toContain('Iron \\| Temple Line2');
    expect(md).not.toContain('secret@example.com');
    expect(md).not.toContain('9876543210');

    const moduleRef = await createGymsDirectoryTestHarness({ readRepo: {}, writeRepo: {} });
    const queryCtrl = moduleRef.get(SuperadminGymsQueryController);
    const cmdCtrl = moduleRef.get(SuperadminGymsCommandController);
    await expect(queryCtrl.listPlans(undefined)).rejects.toThrow(
      SuperadminGymUnauthenticatedException,
    );
    await expect(
      cmdCtrl.deleteGym(undefined, '550e8400-e29b-41d4-a716-446655440510'),
    ).rejects.toThrow(SuperadminGymUnauthenticatedException);

    const methodOrder = Object.getOwnPropertyNames(SuperadminGymsQueryController.prototype);
    expect(methodOrder.indexOf('listPlans')).toBeGreaterThan(-1);
    expect(methodOrder.indexOf('listPlans')).toBeLessThan(methodOrder.indexOf('getGymById'));
    expect(Reflect.getMetadata('path', SuperadminGymsQueryController.prototype.listPlans)).toBe(
      'plans',
    );
  });

  it('wraps GET /gyms in canonical ApiSuccess with meta and emits PII-free markdown on ?format=rag', async () => {
    const wire = SuperadminGymMapper.toWire(buildGymDomainSeed());
    const sample = {
      data: [wire],
      meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    };
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminGymsQueryController.prototype.listGyms,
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
      getHandler: () => SuperadminGymsQueryController.prototype.listGyms,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(String(ragOutput)).not.toContain('ownerEmail');
    expect(String(ragOutput)).not.toContain('phone');
  });
});
