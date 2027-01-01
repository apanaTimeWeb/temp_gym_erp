// RESPONSIBILITY: Unit tests covering pure domain logic, mappers, CSV injection safety, RAG projection, and query/write services.
// FLOW: Jest --runInBand -> verifies exact minor-unit conversions, date normalization, null omission, and honest errors.

import { HttpStatus } from '@nestjs/common';

import {
  buildManualInvoiceNumber,
  convertMajorToMinorUnits,
  escapeCsvCell,
  escapeLikePattern,
  isValidCalendarDate,
  mapDbInvoiceStatusToWire,
  normalizeInvoiceFilters,
  parseRecoveryPolicyJson,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-domain/superadmin-billing-invoices-management.domain';
import {
  SuperadminInvoiceInvalidPayloadException,
  SuperadminInvoiceNotFoundException,
  SuperadminInvoicePdfNotAvailableException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-exceptions/superadmin-billing-invoices-management.exceptions';
import { mapInvoicesToRag } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-mappers/superadmin-billing-invoices-management-rag.mapper';
import {
  buildInvoicesCsvBuffer,
  mapInvoiceRowToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-mappers/superadmin-billing-invoices-management.mapper';
import { mapRecoveryCenterToWire } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-mappers/superadmin-billing-invoices-recovery.mapper';
import { createInvoicesTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-tests/harness/superadmin-billing-invoices-management.harness';

import type { RawPlatformInvoiceRow } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

const BASE_ROW: RawPlatformInvoiceRow = {
  id: '11111111-1111-4111-8111-111111111111',
  gym_id: '22222222-2222-4222-8222-222222222222',
  gym_name: 'Iron Paradise',
  gym_gst_number: null,
  gym_plan_label: 'Pro',
  subscription_plan_name: null,
  invoice_number: 'INV-202612-AABBCCDD',
  subtotal_minor: '499950',
  discount_minor: '0',
  tax_minor: '0',
  total_minor: '499950',
  currency: 'INR',
  status: 'ISSUED',
  invoice_type: 'ONE_TIME',
  plan_name: 'Pro',
  payment_method: null,
  reference_number: null,
  notes: null,
  issued_at: new Date('2026-12-01T00:00:00.000Z'),
  due_at: new Date('2026-12-10T00:00:00.000Z'),
  paid_at: null,
  pdf_object_key: null,
  created_at: new Date('2026-12-01T00:00:00.000Z'),
};

describe('billing-invoices-management domain & mappers', () => {
  it('converts major amounts to exact BigInt minor units without float drift', () => {
    expect(convertMajorToMinorUnits(19.99, 'INR')).toBe(1999n);
    expect(convertMajorToMinorUnits(4999.5, 'INR')).toBe(499950n);
    expect(convertMajorToMinorUnits(1000, 'JPY')).toBe(1000n);
    expect(convertMajorToMinorUnits(12.345, 'KWD')).toBe(12345n);
    expect(() => convertMajorToMinorUnits(10.123, 'INR')).toThrow(
      SuperadminInvoiceInvalidPayloadException,
    );
    expect(() => convertMajorToMinorUnits(0, 'INR')).toThrow(
      SuperadminInvoiceInvalidPayloadException,
    );
    expect(() => convertMajorToMinorUnits(-50, 'INR')).toThrow(
      SuperadminInvoiceInvalidPayloadException,
    );
    expect(() => convertMajorToMinorUnits(1e-7, 'INR')).toThrow(
      SuperadminInvoiceInvalidPayloadException,
    );
    expect(() => convertMajorToMinorUnits(Number.MAX_SAFE_INTEGER, 'INR')).toThrow(
      SuperadminInvoiceInvalidPayloadException,
    );
  });

  it('validates calendar dates, presets, and date ordering strictly', () => {
    expect(isValidCalendarDate('2026-02-28')).toBe(true);
    expect(isValidCalendarDate('2026-02-30')).toBe(false);

    const now = new Date('2026-05-31T10:00:00.000Z');
    expect(normalizeInvoiceFilters({ range: 'last_3_months', now })).toEqual({
      startDate: '2026-02-28',
      endDate: '2026-05-31',
    });
    expect(normalizeInvoiceFilters({ range: 'monthly', now })).toEqual({});
    expect(() =>
      normalizeInvoiceFilters({ startDate: '2026-10-02', endDate: '2026-10-01' }),
    ).toThrow(SuperadminInvoiceInvalidPayloadException);
  });

  it('maps DB statuses and omits null optional wire fields for strict FE Zod compatibility', () => {
    expect(mapDbInvoiceStatusToWire('DRAFT')).toBe('PENDING');
    expect(mapDbInvoiceStatusToWire('ISSUED')).toBe('PENDING');
    expect(mapDbInvoiceStatusToWire('PAID')).toBe('PAID');
    expect(mapDbInvoiceStatusToWire('OVERDUE')).toBe('OVERDUE');
    expect(mapDbInvoiceStatusToWire('FAILED')).toBe('FAILED');

    const wire = mapInvoiceRowToWire(BASE_ROW);
    expect(wire.amount).toBe(499950);
    expect(wire.status).toBe('PENDING');
    expect('paidAt' in wire).toBe(false);
    expect('paymentMethod' in wire).toBe(false);
    expect('taxId' in wire).toBe(false);
  });

  it('neutralizes CSV formulas, LIKE wildcards, and builds PII-free RAG markdown', () => {
    expect(escapeCsvCell('=CMD|calc')).toBe(`"'=CMD|calc"`);
    expect(escapeLikePattern('100%_off\\x')).toBe('100\\%\\_off\\\\x');
    expect(buildManualInvoiceNumber(new Date('2026-12-01T00:00:00Z'), 'abcd1234')).toBe(
      'INV-202612-ABCD1234',
    );

    const csv = buildInvoicesCsvBuffer([
      { ...BASE_ROW, gym_name: '=HACK', gym_gst_number: '27AAAAA0000A1Z5' },
    ]).toString('utf8');
    expect(csv).toContain(`"'=HACK"`);
    expect(csv).toContain('"4999.50"');
    expect(csv).not.toContain('27AAAAA0000A1Z5');

    const wire = mapInvoiceRowToWire({ ...BASE_ROW, gym_gst_number: '27AAAAA0000A1Z5' });
    const rag = mapInvoicesToRag([wire]);
    expect(rag).toContain('4999.50');
    expect(rag).not.toContain('27AAAAA0000A1Z5');
    expect(mapInvoicesToRag([])).toContain('No invoices matched');
  });

  it('maps recovery center cleanly with unconfigured fallback policy and dominant currency', () => {
    expect(parseRecoveryPolicyJson(undefined).firstRetry).toBe('Not configured');
    const payload = mapRecoveryCenterToWire({
      summary: {
        dominant_currency: 'INR',
        failed_count: '2',
        in_recovery_count: '3',
        recovered_income_minor: '120000',
        unrecovered_income_minor: '450000',
      },
      recoveryRows: [
        {
          gym_name: 'Prime Motion',
          invoice_number: 'INV-1',
          total_minor: '200000',
          currency: 'INR',
          recovery_attempts: 2,
          next_retry_at: null,
          days_late: -3,
          failure_reason: null,
        },
      ],
      reconciliationRows: [
        { gym_name: 'Old Gym', total_minor: '50000', currency: 'INR', status: 'VOID' },
      ],
      policyRow: { setting_value_json: { firstRetry: 'Day 1' } },
    });
    expect(payload.summary.recoveredIncome).toBe(120000);
    expect(payload.recovery[0]?.daysLate).toBe(0);
    expect(payload.recovery[0]?.reason).toBe('Not specified');
    expect(payload.policy.firstRetry).toBe('Day 1');
    expect(payload.policy.autoSuspend).toBe('Not configured');
  });

  it('serves honest 404 when invoice or PDF object key is missing and S3 URL when present', async () => {
    const h = createInvoicesTestHarness();
    h.readRepo.findById.mockResolvedValueOnce(null);
    await expect(h.queryService.getInvoiceDownloadUrl(BASE_ROW.id)).rejects.toThrow(
      SuperadminInvoiceNotFoundException,
    );

    h.readRepo.findById.mockResolvedValueOnce(BASE_ROW);
    await expect(h.queryService.getInvoiceDownloadUrl(BASE_ROW.id)).rejects.toThrow(
      SuperadminInvoicePdfNotAvailableException,
    );

    h.readRepo.findById.mockResolvedValueOnce({
      ...BASE_ROW,
      pdf_object_key: 'invoices/2026/sample.pdf',
    });
    const res = await h.queryService.getInvoiceDownloadUrl(BASE_ROW.id);
    expect(res.downloadUrl).toBe('https://storage.example.test/signed-file');

    h.readRepo.listForExport.mockResolvedValueOnce([BASE_ROW]);
    const exp = await h.queryService.exportInvoicesCsv({ page: 1, limit: 10 });
    expect(exp.downloadUrl).toBe('https://storage.example.test/signed-file');
    expect(h.storage.putBuffer).toHaveBeenCalledTimes(1);

    h.writeRepo.createManualPayment.mockResolvedValueOnce({
      ...BASE_ROW,
      status: 'PAID',
      paid_at: new Date('2026-12-01T00:00:00.000Z'),
    });
    const created = await h.orchestrator.recordManualPayment(
      '33333333-3333-4333-8333-333333333333',
      { gymId: BASE_ROW.gym_id, amount: 4999.5, planName: 'Pro', currency: 'INR' },
      '44444444-4444-4444-8444-444444444444',
    );
    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(created.body.data.amount).toBe(499950);
  });
});
