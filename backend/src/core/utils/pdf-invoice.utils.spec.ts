// RESPONSIBILITY: Unit tests for buildSimpleInvoicePdf verifying PDF 1.4 structure, xref offsets, escaping, and exact BigInt minor-unit conversion.

import { buildSimpleInvoicePdf, type InvoicePdfPayload } from '@/core/utils/pdf-invoice.utils';

function basePayload(overrides: Partial<InvoicePdfPayload> = {}): InvoicePdfPayload {
  return {
    invoiceNumber: 'INV-2027-0001',
    gymName: 'Iron (Peak) \\ Studio',
    planName: 'Annual Pro',
    billingCycle: 'ANNUAL',
    status: 'PAID',
    invoiceType: 'SUBSCRIPTION',
    currency: 'INR',
    subtotalMinor: '300000',
    discountMinor: '0',
    taxMinor: '54000',
    totalMinor: '354000',
    issuedAt: '2027-01-01T00:00:00.000Z',
    dueAt: '2027-01-15T00:00:00.000Z',
    paidAt: '2027-01-02T00:00:00.000Z',
    notes: 'Thank you',
    ...overrides,
  };
}

describe('buildSimpleInvoicePdf', () => {
  it('generates valid PDF 1.4 buffer with exact BigInt minor-unit amounts and escaped literals', () => {
    const buf = buildSimpleInvoicePdf(basePayload());
    const text = buf.toString('utf8');

    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('Subtotal:        INR 3000.00');
    expect(text).toContain('Discount:        INR 0.00');
    expect(text).not.toContain('-INR 0.00');
    expect(text).toContain('Tax \\(GST\\):       INR 540.00');
    expect(text).toContain('TOTAL AMOUNT:    INR 3540.00');
    expect(text).toContain('Iron \\(Peak\\) \\\\ Studio');
  });

  it('preserves BIGINT precision beyond Number.MAX_SAFE_INTEGER and formats positive discount once', () => {
    const buf = buildSimpleInvoicePdf(
      basePayload({
        totalMinor: '900719925474099312',
        discountMinor: '5000',
      }),
    );
    const text = buf.toString('utf8');

    expect(text).toContain('TOTAL AMOUNT:    INR 9007199254740993.12');
    expect(text).toContain('Discount:        -INR 50.00');
    expect(text).not.toContain('--INR');
  });

  it('computes accurate xref byte offsets and handles non-numeric minor strings safely', () => {
    const buf = buildSimpleInvoicePdf(
      basePayload({
        subtotalMinor: 'bad-value',
        notes: null,
      }),
    );
    const text = buf.toString('utf8');
    expect(text).toContain('Subtotal:        INR 0.00');
    const startXrefMatch = text.match(/startxref\n(\d+)\n%%EOF/);
    expect(startXrefMatch).not.toBeNull();
    const startXref = Number(startXrefMatch?.[1]);
    expect(buf.subarray(startXref, startXref + 4).toString('utf8')).toBe('xref');
  });
});
