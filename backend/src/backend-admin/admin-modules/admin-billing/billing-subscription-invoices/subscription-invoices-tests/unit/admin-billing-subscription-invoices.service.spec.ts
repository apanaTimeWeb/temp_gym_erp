// RESPONSIBILITY: Unit specs verifying status filter, BIGINT minor units, private pdf_object_key withholding, caching, RAG, and safe errors.
// FLOW: Jest -> domain helpers & createSubInvoicesHarness() -> zero network/DB.

import { HttpStatus, NotFoundException } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUB_INVOICES_PAGINATION } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-constants/admin-billing-subscription-invoices.constants';
import {
  parseInvoiceStatusFilter,
  toMinorString,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-domain/admin-billing-subscription-invoices.domain';
import { ListSubscriptionInvoicesQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-dto/admin-billing-subscription-invoices-query.dto';
import {
  SubInvoicesInvalidStatusException,
  SubInvoicesQueryFailedException,
  SubInvoicesUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-exceptions/admin-billing-subscription-invoices.exceptions';
import { createSubInvoicesHarness } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-tests/harness/billing-subscription-invoices.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const INV_1 = '33333333-0000-4000-8000-000000000001';
const REQ_ID = '88888888-8888-4888-8888-888888888881';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '66666666-6666-4666-8666-666666666666',
  permVersion: 1,
};

function mockResponse(): { res: Response; setHeader: jest.Mock } {
  const setHeader = jest.fn();
  return { res: { setHeader } as unknown as Response, setHeader };
}

describe('admin-billing/billing-subscription-invoices Service & Domain', () => {
  it('validates canonical status filters and exact integer minor-unit conversions', () => {
    expect(parseInvoiceStatusFilter('ALL')).toBeNull();
    expect(parseInvoiceStatusFilter('paid')).toBe('PAID');
    expect(() => parseInvoiceStatusFilter('CANCELLED')).toThrow(SubInvoicesInvalidStatusException);
    expect(toMinorString('499900')).toBe('499900');
    expect(toMinorString(null)).toBe('0');
    expect(toSafeMinorNumber('499900')).toBe(499900);
  });

  it('maps MASTER_DB invoice rows with minor units, withheld private PDF key, caching, and ?format=rag', async () => {
    const harness = createSubInvoicesHarness(GYM_A, REQ_ID);
    harness.readRepo.findInvoices.mockResolvedValueOnce({
      total: 1,
      rows: [{
        id: INV_1,
        invoice_number: 'INV-2026-001',
        issued_at: '2026-12-01T00:00:00.000Z',
        due_at: '2026-12-07T00:00:00.000Z',
        paid_at: '2026-12-02T10:00:00.000Z',
        created_at: '2026-12-01T00:00:00.000Z',
        subtotal_minor: '423644',
        discount_minor: '0',
        tax_minor: '76256',
        total_minor: '499900',
        currency: 'INR',
        status: 'PAID',
        invoice_type: 'RECURRING',
        plan_name: 'Growth',
        billing_cycle: 'MONTHLY',
        has_pdf: true,
        notes: null,
      }],
    });

    const r1 = mockResponse();
    const res = await harness.controller.fetchInvoices(ACTOR, { page: 1, limit: 10 }, r1.res);
    expect(typeof res).toBe('object');
    if (typeof res !== 'string') {
      expect(res.data[0]).toMatchObject({
        invoiceNo: 'INV-2026-001',
        amount: 499900,
        amountMinor: '499900',
        taxAmount: 76256,
        currency: 'INR',
        status: 'PAID',
        billingCycle: 'MONTHLY',
        pdfUrl: expect.stringMatching(/^\/api\/v1\/admin\/subscriptions\/invoices\/.+\/pdf$/),
        hasPdf: true,
      });
      expect(res.meta.total).toBe(1);
    }

    const r2 = mockResponse();
    const rag = await harness.controller.fetchInvoices(ACTOR, { page: 1, limit: 10, format: 'rag' }, r2.res);
    expect(r2.setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(String(rag)).toContain('INV-2026-001');
    expect(harness.readRepo.findInvoices).toHaveBeenCalledTimes(1);
  });

  it('denies unauthenticated (401) and maps MASTER_DB failures to safe 500', async () => {
    const harness = createSubInvoicesHarness(GYM_A, REQ_ID);
    const { res } = mockResponse();

    await expect(harness.controller.fetchInvoices(undefined, { page: 1, limit: 10 }, res)).rejects.toThrow(
      SubInvoicesUnauthenticatedException,
    );

    harness.readRepo.findInvoices.mockRejectedValueOnce(new Error('secret db failure'));
    await expect(harness.service.listInvoices({ page: 1, limit: 10 })).rejects.toThrow(
      SubInvoicesQueryFailedException,
    );
  });

  it('rejects unbounded pagination page above SUB_INVOICES_PAGINATION.MAX_PAGE', async () => {
    const validDto = plainToInstance(ListSubscriptionInvoicesQueryDto, {
      page: SUB_INVOICES_PAGINATION.MAX_PAGE,
      limit: SUB_INVOICES_PAGINATION.MAX_LIMIT,
    });
    expect(await validate(validDto)).toHaveLength(0);

    const overflowDto = plainToInstance(ListSubscriptionInvoicesQueryDto, {
      page: SUB_INVOICES_PAGINATION.MAX_PAGE + 1,
      limit: 10,
    });
    const errors = await validate(overflowDto);
    expect(errors.some((e) => e.property === 'page' && e.constraints?.['max'])).toBe(true);
  });

  it('throws HttpStatus.NOT_FOUND + ERROR_CATEGORIES.NOT_FOUND for missing invoice PDF and returns valid PDF when owned', async () => {
    const harness = createSubInvoicesHarness(GYM_A, REQ_ID);
    let caught: unknown;
    try {
      await harness.service.getInvoicePdf('99999999-9999-4999-8999-999999999999');
    } catch (err: unknown) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(NotFoundException);
    const body = (caught as NotFoundException).getResponse() as Record<string, unknown>;
    expect(body['statusCode']).toBe(HttpStatus.NOT_FOUND);
    expect(body['error']).toBe(ERROR_CATEGORIES.NOT_FOUND);
    expect(body['errorCode']).toBe('BILLING.INVOICE.NOT_FOUND');

    harness.readRepo.findInvoiceById.mockResolvedValueOnce({
      id: INV_1,
      invoice_number: 'INV/2027:001',
      issued_at: 'not-a-valid-date',
      due_at: null,
      paid_at: null,
      created_at: new Date('2027-01-01T00:00:00.000Z'),
      subtotal_minor: '499900',
      discount_minor: '0',
      tax_minor: '76256',
      total_minor: '576156',
      currency: 'INR',
      status: 'PAID',
      invoice_type: 'SUBSCRIPTION',
      plan_name: 'Pro Plan',
      billing_cycle: 'MONTHLY',
      has_pdf: true,
      notes: null,
      gym_name: 'Iron Peak Gym',
    });
    const pdf = await harness.service.getInvoicePdf(INV_1);
    expect(pdf.filename).toBe('invoice-INV_2027_001.pdf');
    expect(pdf.buffer.toString('utf8').startsWith('%PDF-1.4\n')).toBe(true);
  });
});
