import { MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API } from '@/app/frontend_manager/manager_staff_hr/staff_directory/config/manager_staff_hr_staff_directory.url_config';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MOCK_STAFF } from '@/app/frontend_manager/manager_staff_hr/staff_directory/mocks/fixtures/ManagerStaffDirectoryMockData';
import type { Staff } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_hr_staff_directory.types';

let mockStaff = structuredClone(MOCK_STAFF);
let mockStaffIdCounter = 1000;
const idempotencyResponses = new Map<string, { fingerprint: string; status: number; body: unknown }>();

/**
 * @description Provides the ManagerStaffDirectoryMockHandlers implementation for the hr module.
 * @edge-case Preserves 201 Created, X-Cache replay headers, 400/404/409 invariants, pagination meta & cloned payloads.
 */
export function resetManagerStaffDirectoryMockState(): void {
  mockStaff = structuredClone(MOCK_STAFF);
  mockStaffIdCounter = 1000;
  idempotencyResponses.clear();
}

function nextRequestId(): string {
  return crypto.randomUUID();
}

function buildMeta(total: number, page: number, limit: number) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

function successEnvelope<T>(data: T, message = 'Success', meta?: ReturnType<typeof buildMeta>) {
  return { success: true as const, message, data: structuredClone(data), ...(meta ? { meta } : {}), requestId: nextRequestId() };
}

function failureResponse(message: string, errorCode: string, statusCode: number) {
  return HttpResponse.json(
    { success: false as const, message, data: null, errorCode, statusCode, requestId: nextRequestId() },
    { status: statusCode },
  );
}

function checkIdempotency(request: Request, fingerprint: string) {
  const key = request.headers.get('Idempotency-Key')?.trim();
  if (!key) return null;
  const hit = idempotencyResponses.get(key);
  if (!hit) return null;
  if (hit.fingerprint !== fingerprint) {
    return failureResponse('Idempotency-Key was already used for a different request', 'IDEMPOTENCY_KEY_REUSED', StatusCodes.CONFLICT);
  }
  return HttpResponse.json(structuredClone(hit.body) as Record<string, unknown>, {
    status: hit.status,
    headers: { 'X-Cache': 'IDEMPOTENCY_HIT' },
  });
}

function saveIdempotency(request: Request, fingerprint: string, status: number, body: unknown): void {
  const key = request.headers.get('Idempotency-Key')?.trim();
  if (key) idempotencyResponses.set(key, { fingerprint, status, body: structuredClone(body) });
}

export const managerHrHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const role = (url.searchParams.get('role') || '').trim().toLowerCase();
    const parsedPage = Number(url.searchParams.get('page') || '1');
    const parsedLimit = Number(url.searchParams.get('limit') || '10');
    const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit = Number.isSafeInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 10;
    const filtered = mockStaff.filter((staff) => {
      const matchesSearch = !search || [staff.name, staff.email, staff.phone].join(' ').toLowerCase().includes(search);
      const matchesRole = !role || role === 'all' || (staff.role || '').toLowerCase().includes(role);
      return matchesSearch && matchesRole;
    });
    const start = (page - 1) * limit;
    return HttpResponse.json(successEnvelope({ staff: filtered.slice(start, start + limit), total: filtered.length }, 'Success', buildMeta(filtered.length, page, limit)));
  }),
  http.get(ManagerInfrastructureMockApiUrl(`${MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE}/:id`), ({ params }) => {
    const staff = mockStaff.find((s) => s.id === params.id);
    if (!staff) return failureResponse('Not found', 'STAFF.MEMBER.NOT_FOUND', StatusCodes.NOT_FOUND);
    return HttpResponse.json(successEnvelope(staff));
  }),
  http.post(ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE), async ({ request }) => {
    let body: Partial<Staff>;
    try {
      body = (await request.json()) as Partial<Staff>;
    } catch {
      return failureResponse('Malformed JSON payload', 'STAFF.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST);
    }
    const fingerprint = `POST:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = checkIdempotency(request, fingerprint);
    if (replay) return replay;
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const role = String(body.role ?? '').trim();
    if (!name || !email || !phone || !role) {
      return failureResponse('Name, email, phone, and role are required.', 'STAFF.VALIDATION_ERROR', StatusCodes.BAD_REQUEST);
    }
    if (mockStaff.some((s) => s.email.toLowerCase() === email)) {
      return failureResponse('A staff member with this email already exists.', 'STAFF.MEMBER.DUPLICATE_EMAIL', StatusCodes.CONFLICT);
    }
    const newStaff: Staff = {
      id: `stf-${mockStaffIdCounter++}`,
      name,
      email,
      phone,
      role,
      salary: Number.isSafeInteger(Number(body.salary)) && Number(body.salary) >= 0 ? Number(body.salary) : 0,
      branch: body.branch ?? 'Main Branch',
      gender: body.gender ?? 'MALE',
      joinDate: body.joinDate ?? new Date().toISOString().slice(0, 10),
      isActive: body.isActive ?? true,
      ...(body.address !== undefined ? { address: body.address } : {}),
      ...(body.department !== undefined ? { department: body.department } : {}),
      ...(body.salaryType !== undefined ? { salaryType: body.salaryType } : {}),
      ...(body.paymentCycle !== undefined ? { paymentCycle: body.paymentCycle } : {}),
      ...(body.bankName !== undefined ? { bankName: body.bankName } : {}),
      ...(body.ifscCode !== undefined ? { ifscCode: body.ifscCode } : {}),
      ...(body.emergencyContactName !== undefined ? { emergencyContactName: body.emergencyContactName } : {}),
      ...(body.emergencyContactPhone !== undefined ? { emergencyContactPhone: body.emergencyContactPhone } : {}),
      ...(body.certifications !== undefined ? { certifications: body.certifications } : {}),
    };
    mockStaff = [newStaff, ...mockStaff];
    const envelope = successEnvelope(newStaff, 'Created');
    saveIdempotency(request, fingerprint, StatusCodes.CREATED, envelope);
    return HttpResponse.json(envelope, { status: StatusCodes.CREATED });
  }),
  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE}/:id`), async ({ request, params }) => {
    let body: Partial<Staff>;
    try {
      body = (await request.json()) as Partial<Staff>;
    } catch {
      return failureResponse('Malformed JSON payload', 'STAFF.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST);
    }
    const fingerprint = `PATCH:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = checkIdempotency(request, fingerprint);
    if (replay) return replay;
    const idx = mockStaff.findIndex((s) => s.id === params.id);
    if (idx === -1) return failureResponse('Not found', 'STAFF.MEMBER.NOT_FOUND', StatusCodes.NOT_FOUND);
    const updated = { ...mockStaff[idx]!, ...body, id: mockStaff[idx]!.id } as Staff;
    mockStaff[idx] = updated;
    const envelope = successEnvelope(updated, 'Updated');
    saveIdempotency(request, fingerprint, StatusCodes.OK, envelope);
    return HttpResponse.json(envelope);
  }),
  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE}/:id`), ({ request, params }) => {
    const fingerprint = `DELETE:${new URL(request.url).pathname}`;
    const replay = checkIdempotency(request, fingerprint);
    if (replay) return replay;
    const before = mockStaff.length;
    mockStaff = mockStaff.filter((s) => s.id !== params.id);
    if (mockStaff.length === before) return failureResponse('Not found', 'STAFF.MEMBER.NOT_FOUND', StatusCodes.NOT_FOUND);
    const envelope = successEnvelope({ id: String(params.id) }, 'Removed');
    saveIdempotency(request, fingerprint, StatusCodes.OK, envelope);
    return HttpResponse.json(envelope);
  }),
];
