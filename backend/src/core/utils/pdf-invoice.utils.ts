// RESPONSIBILITY: Pure zero-dependency RFC-valid PDF 1.4 invoice generator for downloadable SaaS billing invoices.
// FLOW: SubscriptionInvoicesQueryService -> buildSimpleInvoicePdf(data) -> application/pdf Buffer response.

export interface InvoicePdfPayload {
  readonly invoiceNumber: string;
  readonly gymName: string;
  readonly planName: string;
  readonly billingCycle: string;
  readonly status: string;
  readonly invoiceType: string;
  readonly currency: string;
  readonly subtotalMinor: string;
  readonly discountMinor: string;
  readonly taxMinor: string;
  readonly totalMinor: string;
  readonly issuedAt: string;
  readonly dueAt: string | null;
  readonly paidAt: string | null;
  readonly notes: string | null;
}

function escapePdfText(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    const ch = code < 0x20 || code > 0x7e ? ' ' : raw[i] ?? ' ';
    if (ch === '\\') out += '\\\\';
    else if (ch === '(') out += '\\(';
    else if (ch === ')') out += '\\)';
    else out += ch;
  }
  return out;
}

function parseMinorBigInt(minorStr: string): bigint | null {
  const trimmed = minorStr.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  return BigInt(trimmed);
}

function formatMajor(minorStr: string, currency: string): string {
  const parsed = parseMinorBigInt(minorStr);
  if (parsed === null) return `${currency} 0.00`;
  const negative = parsed < 0n;
  const abs = negative ? -parsed : parsed;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `${currency} ${negative ? '-' : ''}${whole.toString()}.${frac}`;
}

function formatDiscount(discountMinor: string, currency: string): string {
  const parsed = parseMinorBigInt(discountMinor);
  if (parsed === null || parsed === 0n) return `${currency} 0.00`;
  const abs = parsed < 0n ? -parsed : parsed;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `-${currency} ${whole.toString()}.${frac}`;
}

/**
 * Generates a single-page valid PDF 1.4 buffer containing itemized SaaS invoice fields.
 */
export function buildSimpleInvoicePdf(data: InvoicePdfPayload): Buffer {
  const lines: Array<{ text: string; size: number; y: number; bold?: boolean }> = [
    { text: 'SMART GYM 360 - SAAS INVOICE', size: 18, y: 760, bold: true },
    { text: `Invoice No: ${data.invoiceNumber}`, size: 12, y: 728, bold: true },
    { text: `Status: ${data.status}   |   Type: ${data.invoiceType}`, size: 10, y: 708 },
    { text: `Billed To: ${data.gymName}`, size: 11, y: 676 },
    { text: `Plan: ${data.planName} (${data.billingCycle})`, size: 11, y: 656 },
    { text: `Issued: ${data.issuedAt.slice(0, 10)}`, size: 10, y: 626 },
    { text: `Due: ${data.dueAt ? data.dueAt.slice(0, 10) : 'N/A'}`, size: 10, y: 608 },
    { text: `Paid: ${data.paidAt ? data.paidAt.slice(0, 10) : 'Unpaid'}`, size: 10, y: 590 },
    { text: '--------------------------------------------------------------------', size: 10, y: 562 },
    { text: `Subtotal:        ${formatMajor(data.subtotalMinor, data.currency)}`, size: 11, y: 538 },
    { text: `Discount:        ${formatDiscount(data.discountMinor, data.currency)}`, size: 11, y: 518 },
    { text: `Tax (GST):       ${formatMajor(data.taxMinor, data.currency)}`, size: 11, y: 498 },
    { text: '--------------------------------------------------------------------', size: 10, y: 478 },
    { text: `TOTAL AMOUNT:    ${formatMajor(data.totalMinor, data.currency)}`, size: 13, y: 454, bold: true },
  ];

  if (data.notes && data.notes.trim().length > 0) {
    lines.push({ text: `Notes: ${data.notes.trim().slice(0, 90)}`, size: 9, y: 414 });
  }
  lines.push({ text: 'This is a computer-generated invoice and requires no signature.', size: 9, y: 80 });

  const streamOps = lines
    .map((line) => {
      const font = line.bold ? '/F2' : '/F1';
      return `BT ${font} ${line.size} Tf 50 ${line.y} Td (${escapePdfText(line.text)}) Tj ET`;
    })
    .join('\n');

  const streamBytes = Buffer.byteLength(streamOps, 'utf8');
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamOps}\nendstream\nendobj\n`,
  ];

  let body = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body, 'utf8'));
    body += obj;
  }

  const xrefStart = Buffer.byteLength(body, 'utf8');
  body += `xref\n0 ${objects.length + 1}\n`;
  body += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    body += `${String(offsets[i] ?? 0).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(body, 'utf8');
}
