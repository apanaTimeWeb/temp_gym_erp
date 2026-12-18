import { MANAGER_INQUIRIES_PIPELINE_API } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/config/manager_inquiries_pipeline.url_config';
import { http, HttpResponse } from 'msw';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';



import { MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline.constants';
import { MOCK_INQUIRIES, MOCK_INQUIRY_STATS } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/mocks/fixtures/ManagerInquiriesPipelineMockData';
import type { InquiryFormValues } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline_form.types';
import type { Inquiry } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline.types';


let mockInquiries = structuredClone(MOCK_INQUIRIES);

export let mockConvertedMemberIdCounter = 1000;
let mockInquiryIdCounter = 1000;
/**
 * @description Provides the ManagerInquiriesPipelineMockHandlers implementation for the inquiries module.
 * @dependencies @/app/frontend_manager/manager_inquiries_crm/manager_inquiries_mocks/manager_inquiries_mocks_fixtures/ManagerInquiriesPipelineMockData; @/app/frontend_manager/manager_inquiries_crm/manager_inquiries_url_config; @/app/frontend_manager/manager_infrastructure/manager_infrastructure_constants/ManagerHttpStatus; @/app/frontend_manager/manager_infrastructure/manager_infrastructure_utils/ManagerMockApiUrl; @/app/frontend_manager/manager_inquiries_crm/manager_inquiries_types/ManagerInquiriesPipelineFormTypes
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
export function resetManagerInquiriesPipelineMockState(): void {
  mockInquiries = structuredClone(MOCK_INQUIRIES);
  mockConvertedMemberIdCounter = 1000;
  mockInquiryIdCounter = 1000;
  idempotencyRecords.clear();
}

const idempotencyRecords = new Map<string, { fingerprint: string; response: Record<string, unknown> }>();

export const managerInquiriesHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const status = url.searchParams.get('status');
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = Math.max(parseInt(url.searchParams.get('limit') || '10', 10), 1);
    const date = url.searchParams.get('date') || '';

    let results = [...mockInquiries];
    if (search) {
      results = results.filter(i => i.name.toLowerCase().includes(search) || i.phone.includes(search) || (i.email && i.email.toLowerCase().includes(search)));
    }
    if (status && status !== 'ALL' && status !== 'all' && status !== MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.ALL) {
      results = results.filter(i => i.status === status);
    }
    if (date) {
      results = results.filter(i => i.createdAt?.slice(0, 10) === date || i.followUpDate?.slice(0, 10) === date);
    }
    
    const total = results.length;
    const start = (page - 1) * limit;
    const paginated = results.slice(start, start + limit);

    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Inquiries fetched', data: { inquiries: paginated, total, page, limit } });
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.PLANS), () => {
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Plans fetched', data: [{ name: 'Personal Training' }, { name: 'Yoga Class' }, { name: 'CrossFit' }] });
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.PLANS_SNAPSHOT), () => {
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Plans fetched', data: [
      { id: '1', name: 'Standard Plan', price1Month: 100000, price3Month: 250000, price6Month: 450000, price12Month: 800000, priceCustom: 5000 },
      { id: '2', name: 'Premium Plan', price1Month: 200000, price3Month: 500000, price6Month: 900000, price12Month: 1500000, priceCustom: 10000 }
    ]});
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.STATS), () => {
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Stats fetched', data: MOCK_INQUIRY_STATS });
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.GET_ONE(':id')), ({ params }) => {
    const item = mockInquiries.find(i => i.id === params.id);
    if (!item) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.NOT_FOUND, data: null, errorCode: 'NOT_FOUND', message: 'Not found' }, { status: MANAGER_HTTP_STATUS.NOT_FOUND });
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Inquiry fetched', data: item });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.CONVERT(':id')), async ({ params, request }) => {
    const key = request.headers.get('Idempotency-Key');
    const rawBody = await request.text();
    const fp = `CONVERT:${String(params.id)}:${rawBody}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fp) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.CONFLICT, data: null, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused' }, { status: MANAGER_HTTP_STATUS.CONFLICT });
      if (existing) return HttpResponse.json(existing.response);
    }
    const idx = mockInquiries.findIndex(i => i.id === params.id);
    const item = mockInquiries[idx];
    if (idx === -1 || !item) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Not found', data: null }, { status: MANAGER_HTTP_STATUS.NOT_FOUND });
    item.status = MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.CONVERTED;
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Converted to member successfully', data: { memberId: `mem-${mockConvertedMemberIdCounter++}` } };
    if (key) idempotencyRecords.set(key, { fingerprint: fp, response });
    return HttpResponse.json(response);
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), async ({ request }) => {
    const body = await request.json() as Partial<InquiryFormValues>;
    const key = request.headers.get('Idempotency-Key');
    const fp = `CREATE:${JSON.stringify(body)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fp) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.CONFLICT, data: null, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused' }, { status: MANAGER_HTTP_STATUS.CONFLICT });
      if (existing) return HttpResponse.json(existing.response);
    }
    const newInquiry: Inquiry = {
      id: `inq-${mockInquiryIdCounter++}`,
      name: body.name || 'New Lead',
      phone: body.phone || '',
      email: body.email,
      interest: body.interest || '',
      status: body.status || MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.NEW,
      source: body.source,
      notes: body.notes,
      createdAt: new Date().toISOString(),
      followUpLogs: []
    };
    mockInquiries = [newInquiry, ...mockInquiries];
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Inquiry created successfully', data: newInquiry };
    if (key) idempotencyRecords.set(key, { fingerprint: fp, response });
    return HttpResponse.json(response);
  }),

  http.patch(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.GET_ONE(':id')), async ({ request, params }) => {
    const body = await request.json() as Partial<InquiryFormValues>;
    const idx = mockInquiries.findIndex(i => i.id === params.id);
    if (idx === -1) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.NOT_FOUND, data: null, errorCode: 'NOT_FOUND', message: 'Not found' }, { status: MANAGER_HTTP_STATUS.NOT_FOUND });
    mockInquiries[idx] = { ...mockInquiries[idx], ...body } as Inquiry;
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Inquiry updated successfully', data: mockInquiries[idx] });
  }),

  http.delete(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.GET_ONE(':id')), ({ params }) => {
    if (!mockInquiries.some((inquiry) => inquiry.id === params.id)) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Not found', data: null }, { status: MANAGER_HTTP_STATUS.NOT_FOUND });
    mockInquiries = mockInquiries.filter(i => i.id !== params.id);
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Inquiry deleted successfully', data: { id: params.id } });
  })
];
