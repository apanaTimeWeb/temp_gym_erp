// RESPONSIBILITY: Unit tests for payment methods masking, PCI redaction, single-default switch, remove-default 409, RAG, and idempotency replay.
// FLOW: Jest -> createPaymentMethodsHarness() -> verifies controllers/services/domain helpers.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  maskPaymentUpiIdentifier,
  sanitizeLast4,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-domain/admin-billing-subscription-payment-methods.domain';
import {
  PaymentMethodsCannotRemoveDefaultException,
  PaymentMethodsInvalidIdException,
  PaymentMethodsNotFoundException,
  PaymentMethodsQueryFailedException,
  PaymentMethodsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-exceptions/admin-billing-subscription-payment-methods.exceptions';
import { mapPaymentMethodsToRag } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-mappers/admin-billing-subscription-payment-methods-rag.mapper';
import {
  TenantPaymentMethodType,
  type TenantPaymentMethodEntity,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/tenant-payment-method.entity';
import {
  MOCK_PAYMENT_METHOD_CARD,
  MOCK_PAYMENT_METHOD_UPI,
  PAYMENT_METHODS_MOCK_SCENARIOS,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-tests/fixtures/admin-billing-subscription-payment-methods-mock-scenarios';
import { createPaymentMethodsHarness } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-tests/harness/billing-subscription-payment-methods.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { Response } from 'express';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const REQ_ID = '99999999-9999-4999-8999-999999999999';
const PM_CARD = '94000000-0000-4000-8000-000000000001';
const PM_UPI = '94000000-0000-4000-8000-000000000002';
const IDEM_KEY = '77777777-7777-4777-8777-777777777777';
const ACTOR: AuthenticatedActor = {
  userId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-1',
  permVersion: 1,
};

function makeRes(): { status: jest.Mock; setHeader: jest.Mock } {
  return { status: jest.fn(), setHeader: jest.fn() };
}

function makeCacheMock(): { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock; delMany: jest.Mock } {
  return {
    buildKey: jest.fn((ns: string, tenant: string, id: string) => `cache:${ns}:${tenant}:${id}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };
}

function makeUowMock(): { execute: jest.Mock; runAfterCommit: () => Promise<void> } {
  const hooks: Array<() => Promise<void> | void> = [];
  const execute = jest.fn(
    async (
      _ds: unknown,
      work: (s: { manager: unknown; onAfterCommit(fn: () => Promise<void> | void): void }) => Promise<unknown>,
    ) => work({ manager: {}, onAfterCommit: (fn) => { hooks.push(fn); } }),
  );
  const runAfterCommit = async (): Promise<void> => {
    for (const h of hooks) await h();
  };
  return { execute, runAfterCommit };
}

describe('AdminBillingSubscriptionPaymentMethods Service & Domain', () => {
  it('masks UPI identifiers, validates last4, projects RAG markdown, and holds 8 scenarios', () => {
    expect(maskPaymentUpiIdentifier('gymsmart@okaxis')).toBe('gy••••••@okaxis');
    expect(maskPaymentUpiIdentifier('x@bank')).toBe('•••@bank');
    expect(maskPaymentUpiIdentifier('invalid')).toBe('••••');
    expect(sanitizeLast4('4242')).toBe('4242');
    expect(sanitizeLast4('42421234')).toBeUndefined();
    const rag = mapPaymentMethodsToRag([MOCK_PAYMENT_METHOD_CARD, MOCK_PAYMENT_METHOD_UPI]);
    expect(rag).toContain('Visa •••• 4242');
    expect(rag).toContain('gy••••••@okaxis');
    expect(Object.keys(PAYMENT_METHODS_MOCK_SCENARIOS)).toHaveLength(8);
  });

  it('lists PCI-safe payment methods without exposing gateway_token_id and maps DB errors safely', async () => {
    const cache = makeCacheMock();
    const h = await createPaymentMethodsHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      redisCache: cache,
      readRepo: {
        findActiveByGym: jest.fn().mockResolvedValue([
          {
            id: PM_CARD, method_type: TenantPaymentMethodType.CARD, brand: 'Visa', last4: '4242',
            upi_id_masked: null, bank_name: null, expiry_month: 12, expiry_year: 2028, is_default: true,
          },
          {
            id: PM_UPI, method_type: TenantPaymentMethodType.UPI, brand: null, last4: null,
            upi_id_masked: 'gymsmart@okaxis', bank_name: null, expiry_month: null, expiry_year: null, is_default: false,
          },
        ]),
      },
    });
    const list = await h.queryController.fetchPaymentMethods(ACTOR, {});
    expect(list).toHaveLength(2);
    expect(list[1]?.upiId).toBe('gy••••••@okaxis');
    expect(JSON.stringify(list)).not.toContain('gatewayTokenId');
    expect(JSON.stringify(list)).not.toContain('gateway_token_id');
    await expect(h.queryController.fetchPaymentMethods(undefined, {})).rejects.toThrow(
      PaymentMethodsUnauthenticatedException,
    );
    await h.moduleRef.close();

    const failH = await createPaymentMethodsHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      redisCache: makeCacheMock(),
      readRepo: { findActiveByGym: jest.fn().mockRejectedValue(new Error('secret db failure')) },
    });
    await expect(failH.queryController.fetchPaymentMethods(ACTOR, {})).rejects.toThrow(
      PaymentMethodsQueryFailedException,
    );
    await failH.moduleRef.close();
  });

  it('switches default atomically, invalidates cache after commit, and blocks deleting default (409)', async () => {
    const cache = makeCacheMock();
    const uow = makeUowMock();
    const clearDefaultFlags = jest.fn().mockResolvedValue(undefined);
    const markAsDefault = jest.fn().mockResolvedValue(1);
    const softDeleteNonDefault = jest.fn().mockResolvedValue(1);
    const recordEventAndAudit = jest.fn().mockResolvedValue(undefined);
    const rows = [
      { id: PM_CARD, methodType: TenantPaymentMethodType.CARD, isDefault: true } as TenantPaymentMethodEntity,
      { id: PM_UPI, methodType: TenantPaymentMethodType.UPI, isDefault: false } as TenantPaymentMethodEntity,
    ];

    const h = await createPaymentMethodsHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      unitOfWork: { execute: uow.execute },
      idempotency: {
        executeOnce: (async <T extends Record<string, unknown>>(
          _i: unknown,
          fn: () => Promise<{ statusCode: number; body: T }>,
        ) => ({ replayed: false, ...(await fn()) })) as IdempotencyService['executeOnce'],
      },
      redisCache: cache,
      writeRepo: {
        lockAllActiveByGym: jest.fn().mockResolvedValue(rows),
        clearDefaultFlags,
        markAsDefault,
        softDeleteNonDefault,
        recordEventAndAudit,
      },
    });

    await expect(
      h.commandController.setDefaultPaymentMethod(ACTOR, { id: 'pm1' }, IDEM_KEY, undefined, makeRes() as unknown as Response),
    ).rejects.toThrow(PaymentMethodsInvalidIdException);
    await expect(
      h.commandController.setDefaultPaymentMethod(
        ACTOR,
        { id: '94000000-0000-4000-8000-000000000099' },
        IDEM_KEY,
        undefined,
        makeRes() as unknown as Response,
      ),
    ).rejects.toThrow(PaymentMethodsNotFoundException);

    // Promoting non-default clears old default first, emits audit+outbox, invalidates afterCommit
    const res = makeRes();
    const promoted = await h.commandController.setDefaultPaymentMethod(
      ACTOR,
      { id: PM_UPI },
      IDEM_KEY,
      undefined,
      res as unknown as Response,
    );
    expect(promoted.data).toBeNull();
    expect(res.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(clearDefaultFlags).toHaveBeenCalledTimes(1);
    expect(markAsDefault).toHaveBeenCalledTimes(1);
    expect(recordEventAndAudit).toHaveBeenCalledTimes(1);
    expect(cache.delMany).not.toHaveBeenCalled();
    await uow.runAfterCommit();
    expect(cache.delMany).toHaveBeenCalledTimes(1);

    // Already-default is a safe no-op
    await h.commandController.setDefaultPaymentMethod(ACTOR, { id: PM_CARD }, IDEM_KEY, undefined, makeRes() as unknown as Response);
    expect(clearDefaultFlags).toHaveBeenCalledTimes(1);

    // Removing active default is blocked with 409
    await expect(
      h.commandController.removePaymentMethod(ACTOR, { id: PM_CARD }, IDEM_KEY, undefined, makeRes() as unknown as Response),
    ).rejects.toThrow(PaymentMethodsCannotRemoveDefaultException);

    // Removing non-default succeeds
    const removed = await h.commandController.removePaymentMethod(
      ACTOR,
      { id: PM_UPI },
      IDEM_KEY,
      undefined,
      makeRes() as unknown as Response,
    );
    expect(removed.data).toBeNull();
    expect(softDeleteNonDefault).toHaveBeenCalledTimes(1);
    await h.moduleRef.close();
  });

  it('sets X-Cache: IDEMPOTENCY_HIT header on replayed mutation', async () => {
    const res = makeRes();
    const h = await createPaymentMethodsHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: HttpStatus.OK,
          body: { success: true, message: 'ok', data: null, requestId: REQ_ID },
        }),
      },
    });
    const out = await h.commandController.removePaymentMethod(ACTOR, { id: PM_UPI }, IDEM_KEY, undefined, res as unknown as Response);
    expect(out.data).toBeNull();
    expect(res.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    await h.moduleRef.close();
  });
});
