// RESPONSIBILITY: Contract tests validating DTO boundaries, auth rejection, idempotency replay headers, and 8-state envelopes.
// FLOW: Jest --runInBand -> class-validator + controllers + INVOICES_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { SuperadminInvoicesListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-dto/superadmin-billing-invoices-list-query.dto';
import { SuperadminManualPaymentDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-dto/superadmin-billing-invoices-manual-payment.dto';
import { SuperadminInvoiceUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-exceptions/superadmin-billing-invoices-management.exceptions';
import { INVOICES_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-tests/fixtures/superadmin-billing-invoices-management.mock-scenarios';
import { createInvoicesTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-tests/harness/superadmin-billing-invoices-management.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '33333333-3333-4333-8333-333333333333',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555555',
  permVersion: 1,
};

describe('billing-invoices-management contract & DTO verification', () => {
  it('validates list query and rejects oversized limits or bad dates', async () => {
    const valid = plainToInstance(SuperadminInvoicesListQueryDto, {
      page: '1',
      limit: '25',
      range: 'this_month',
      status: 'pending',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.status).toBe('PENDING');

    const bad = plainToInstance(SuperadminInvoicesListQueryDto, {
      limit: '500',
      startDate: '01-01-2026',
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(2);
  });

  it('normalizes blank optional manual-payment fields and rejects invalid UUID or non-positive amounts', async () => {
    const valid = plainToInstance(SuperadminManualPaymentDto, {
      gymId: '22222222-2222-4222-8222-222222222222',
      amount: 1000.25,
      planName: 'Pro',
      currency: 'inr',
      paymentMethod: 'upi',
      referenceNumber: '   ',
      notes: '',
      paymentDate: '2026-12-23',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.currency).toBe('INR');
    expect(valid.paymentMethod).toBe('UPI');
    expect(valid.referenceNumber).toBeUndefined();
    expect(valid.notes).toBeUndefined();

    const invalid = plainToInstance(SuperadminManualPaymentDto, {
      gymId: 'not-a-uuid',
      amount: -5,
      planName: '',
    });
    expect((await validate(invalid)).length).toBeGreaterThanOrEqual(3);
  });

  it('rejects unauthenticated controller access and sets X-Cache header on idempotency replay', async () => {
    const h = createInvoicesTestHarness();
    await expect(h.queryController.listInvoices(undefined, { page: 1, limit: 10 })).rejects.toThrow(
      SuperadminInvoiceUnauthenticatedException,
    );
    await expect(h.queryController.listTenants(undefined)).rejects.toThrow(
      SuperadminInvoiceUnauthenticatedException,
    );
    await expect(
      h.commandController.resendInvoice(
        undefined,
        '11111111-1111-4111-8111-111111111111',
        undefined,
        undefined,
        {} as Response,
      ),
    ).rejects.toThrow(SuperadminInvoiceUnauthenticatedException);

    const status = jest.fn();
    const setHeader = jest.fn();
    h.idempotency.executeOnce.mockResolvedValueOnce({
      replayed: true,
      statusCode: HttpStatus.OK,
      body: {
        success: true,
        message: 'Invoice resend queued for delivery.',
        data: null,
        requestId: '00000000-0000-4000-8000-000000000999',
      },
    });
    const res = await h.commandController.resendInvoice(
      ACTOR,
      '11111111-1111-4111-8111-111111111111',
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
    expect(INVOICES_MOCK_SCENARIOS.success.success).toBe(true);
    expect(INVOICES_MOCK_SCENARIOS.empty.data).toEqual([]);
    expect(INVOICES_MOCK_SCENARIOS.validationError.validationErrors[0]?.field).toBe('amount');
    expect(INVOICES_MOCK_SCENARIOS.unauthorized.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    expect(INVOICES_MOCK_SCENARIOS.forbidden.statusCode).toBe(HttpStatus.FORBIDDEN);
    expect(INVOICES_MOCK_SCENARIOS.notFound.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(INVOICES_MOCK_SCENARIOS.serverError.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });
});
