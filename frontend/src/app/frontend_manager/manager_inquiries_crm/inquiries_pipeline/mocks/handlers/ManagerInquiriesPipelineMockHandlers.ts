import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_INQUIRIES_PIPELINE_API } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/config/manager_inquiries_pipeline.url_config';
import { MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline.constants';
import { MOCK_INQUIRIES } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/mocks/fixtures/ManagerInquiriesPipelineMockData';
import type { InquiryFormValues } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline_form.types';
import type { Inquiry } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline.types';

let mockInquiries: Inquiry[] = structuredClone(MOCK_INQUIRIES);

export let mockConvertedMemberIdCounter = 1000;
let mockInquiryIdCounter = 1000;
const idempotencyRecords = new Map<string, { fingerprint: string; status: number; response: Record<string, unknown> }>();

function invalidJsonResponse() {
  return HttpResponse.json(
    { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.BAD_REQUEST, errorCode: 'INVALID_JSON', message: 'Invalid JSON payload.', data: null },
    { status: StatusCodes.BAD_REQUEST },
  );
}

function parsePositiveInt(raw: string | null, fallback: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) return fallback;
  return Math.min(num, max);
}

function computeStats(list: readonly Inquiry[]) {
  const followUpStatuses = new Set(['FOLLOW_UP', 'CONTACTED', 'TRIAL_BOOKED']);
  return {
    total: list.length,
    new: list.filter((i) => i.status === 'NEW').length,
    followUp: list.filter((i) => followUpStatuses.has(i.status)).length,
    converted: list.filter((i) => i.status === 'CONVERTED').length,
    lost: list.filter((i) => i.status === 'LOST').length,
  };
}

/**
 * @description Provides stateful MSW handlers with query filtering, pagination meta, and conflict/validation parity for inquiries tests.
 * @dependencies Uses module URL config, fixtures, constants, and StatusCodes.
 * @edge-case Replays cached status/body for Idempotency-Key and rejects duplicate conversion with 409 ALREADY_CONVERTED.
 */
export function resetManagerInquiriesPipelineMockState(): void {
  mockInquiries = structuredClone(MOCK_INQUIRIES);
  mockConvertedMemberIdCounter = 1000;
  mockInquiryIdCounter = 1000;
  idempotencyRecords.clear();
}

export const managerInquiriesHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = url.searchParams.get('status');
    const page = parsePositiveInt(url.searchParams.get('page'), 1, 10_000);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 10, 100);
    const date = url.searchParams.get('date') || '';
    const followUpStatuses = new Set(['FOLLOW_UP', 'CONTACTED', 'TRIAL_BOOKED']);

    let results = [...mockInquiries];
    if (search) {
      results = results.filter((i) =>
        i.name.toLowerCase().includes(search) ||
        i.phone.includes(search) ||
        (i.email && i.email.toLowerCase().includes(search)) ||
        i.interest.toLowerCase().includes(search),
      );
    }
    if (status && status !== 'ALL' && status !== 'all' && status !== MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.ALL) {
      results = status === 'FOLLOW_UP'
        ? results.filter((i) => followUpStatuses.has(i.status))
        : results.filter((i) => i.status === status);
    }
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      results = results.filter((i) => i.createdAt?.slice(0, 10) === date || i.followUpDate?.slice(0, 10) === date);
    }

    const total = results.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const paginated = results.slice(start, start + limit);

    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Inquiries fetched',
      data: { inquiries: paginated, total, page, limit },
      meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
    });
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.PLANS), () =>
    HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Plans fetched', data: [{ name: 'Personal Training' }, { name: 'Yoga Class' }, { name: 'CrossFit' }] }),
  ),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.PLANS_SNAPSHOT), () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Plans fetched',
      data: [
        { id: '1', name: 'Standard Plan', price1Month: 100000, price3Month: 250000, price6Month: 450000, price12Month: 800000, priceCustom: 5000 },
        { id: '2', name: 'Premium Plan', price1Month: 200000, price3Month: 500000, price6Month: 900000, price12Month: 1500000, priceCustom: 10000 },
      ],
    }),
  ),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.STATS), () =>
    HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Stats fetched', data: computeStats(mockInquiries) }),
  ),

  http.get(ManagerInfrastructureMockApiUrl(`${MANAGER_INQUIRIES_PIPELINE_API.BASE}/:id`), ({ params }) => {
    const item = mockInquiries.find((i) => i.id === params.id);
    if (!item) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, data: null, errorCode: 'INQUIRIES.INQUIRY.NOT_FOUND', message: 'Not found' },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Inquiry fetched', data: item });
  }),

  http.post(ManagerInfrastructureMockApiUrl(`${MANAGER_INQUIRIES_PIPELINE_API.BASE}/:id/convert`), async ({ params, request }) => {
    const key = request.headers.get('Idempotency-Key');
    const rawBody = await request.text();
    const fp = `CONVERT:${String(params.id)}:${rawBody}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fp) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, data: null, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused' },
          { status: StatusCodes.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response, { status: existing.status });
    }
    const idx = mockInquiries.findIndex((i) => i.id === params.id);
    const item = idx >= 0 ? mockInquiries[idx] : undefined;
    if (!item) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'INQUIRIES.INQUIRY.NOT_FOUND', message: 'Not found', data: null },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    if (item.status === MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.CONVERTED) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, errorCode: 'INQUIRIES.INQUIRY.ALREADY_CONVERTED', message: 'This inquiry has already been converted to a member.', data: null },
        { status: StatusCodes.CONFLICT },
      );
    }
    item.status = MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.CONVERTED;
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Converted to member successfully', data: { memberId: `mem-${mockConvertedMemberIdCounter++}` } };
    if (key) idempotencyRecords.set(key, { fingerprint: fp, status: StatusCodes.CREATED, response });
    return HttpResponse.json(response, { status: StatusCodes.CREATED });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), async ({ request }) => {
    let body: Partial<InquiryFormValues>;
    try {
      body = (await request.json()) as Partial<InquiryFormValues>;
    } catch {
      return invalidJsonResponse();
    }
    const key = request.headers.get('Idempotency-Key');
    const fp = `CREATE:${JSON.stringify(body)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fp) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, data: null, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused' },
          { status: StatusCodes.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response, { status: existing.status });
    }
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const interest = typeof body.interest === 'string' ? body.interest.trim() : '';
    if (name.length < 2 || !phone || interest.length < 2) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.BAD_REQUEST, errorCode: 'VALIDATION_ERROR', message: 'Validation failed for inquiry.', data: null },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const newInquiry: Inquiry = {
      id: `inq-${mockInquiryIdCounter++}`,
      name,
      phone,
      email: body.email,
      interest,
      status: body.status || MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.NEW,
      source: body.source,
      notes: body.notes,
      createdAt: new Date().toISOString(),
      followUpLogs: [],
    };
    mockInquiries = [newInquiry, ...mockInquiries];
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Inquiry created successfully', data: newInquiry };
    if (key) idempotencyRecords.set(key, { fingerprint: fp, status: StatusCodes.CREATED, response });
    return HttpResponse.json(response, { status: StatusCodes.CREATED });
  }),

  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_INQUIRIES_PIPELINE_API.BASE}/:id`), async ({ request, params }) => {
    let body: Partial<InquiryFormValues>;
    try {
      body = (await request.json()) as Partial<InquiryFormValues>;
    } catch {
      return invalidJsonResponse();
    }
    const idx = mockInquiries.findIndex((i) => i.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, data: null, errorCode: 'INQUIRIES.INQUIRY.NOT_FOUND', message: 'Not found' },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    mockInquiries[idx] = { ...mockInquiries[idx], ...body } as Inquiry;
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Inquiry updated successfully', data: mockInquiries[idx] });
  }),

  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_INQUIRIES_PIPELINE_API.BASE}/:id`), ({ params }) => {
    if (!mockInquiries.some((inquiry) => inquiry.id === params.id)) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'INQUIRIES.INQUIRY.NOT_FOUND', message: 'Not found', data: null },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    mockInquiries = mockInquiries.filter((i) => i.id !== params.id);
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Inquiry deleted successfully', data: { id: params.id } });
  }),
];
