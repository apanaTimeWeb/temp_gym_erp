// RESPONSIBILITY: Owns MSW handlers for Admin Branches reads and idempotent create/update/status mutations.
// DATA FLOW: Admin Branches API → module-owned MSW handler → byte-for-byte ApiResponse<T> → TanStack Query/UI.

import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { ADMIN_GYMS_BRANCHES_DIRECTORY_API } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/config/admin_gyms_branches_directory.url_config';
import { BRANCH_TIME_RANGE_MULTIPLIERS } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/mocks/fixtures/AdminGymsBranchesDirectoryMockConstants';
import { MOCK_BRANCHES } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/mocks/fixtures/AdminGymsBranchesDirectoryMockFixtures';
import type { AdminBranchesTimeRange } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTimeRangeTypes';
import type {
  Branch,
  CreateBranchPayload,
  UpdateBranchPayload,
  UpdateBranchStatusPayload,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTypes';

let mockBranchRows: Branch[] = MOCK_BRANCHES.map((branch) => ({ ...branch }));

function scaleBranch(branch: Branch, multiplier: number): Branch {
  return { ...branch, revenue: Math.round(branch.revenue * multiplier), expenses: Math.round(branch.expenses * multiplier) };
}

function fail(statusCode: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { errorCode, statusCode, requestId: globalThis.crypto.randomUUID(), success: false, message, data: null },
    { status: statusCode },
  );
}

export const adminBranchesMockHandlers = [
  http.get(`*${ADMIN_GYMS_BRANCHES_DIRECTORY_API.base}`, ({ request }) => {
    const url = new URL(request.url);
    const rangeValue = url.searchParams.get('range') ?? 'monthly';
    if (rangeValue === 'custom') {
      const startDate = url.searchParams.get('startDate') ?? '';
      const endDate = url.searchParams.get('endDate') ?? '';
      const valid = /^\d{4}-\d{2}-\d{2}$/.test(startDate) && /^\d{4}-\d{2}-\d{2}$/.test(endDate) && startDate <= endDate;
      if (!valid) return fail(StatusCodes.BAD_REQUEST, 'ADMIN_API_BAD_REQUEST', 'A valid startDate and endDate are required for custom range');
      return fail(StatusCodes.NOT_IMPLEMENTED, 'ADMIN_API_NOT_IMPLEMENTED', 'Custom-range branch aggregates require server time-series data not present in the supplied fixtures');
    }
    const range = rangeValue as AdminBranchesTimeRange;
    const multiplier = BRANCH_TIME_RANGE_MULTIPLIERS[range] ?? BRANCH_TIME_RANGE_MULTIPLIERS.monthly;
    return HttpResponse.json({ success: true, message: 'Success', data: mockBranchRows.map((b) => scaleBranch(b, multiplier)), requestId: globalThis.crypto.randomUUID() });
  }),

  http.get(`*${ADMIN_GYMS_BRANCHES_DIRECTORY_API.detailPattern}`, ({ params }) => {
    const branch = mockBranchRows.find((item) => item.id === String(params.branchId));
    if (!branch) return fail(StatusCodes.NOT_FOUND, 'GYMS.BRANCH.NOT_FOUND', 'Branch not found');
    return HttpResponse.json({ success: true, message: 'Branch detail loaded', data: branch, requestId: globalThis.crypto.randomUUID() });
  }),

  http.post(`*${ADMIN_GYMS_BRANCHES_DIRECTORY_API.create}`, async ({ request }) => {
    if (!request.headers.get('Idempotency-Key')) {
      return fail(StatusCodes.BAD_REQUEST, 'IDEMPOTENCY.KEY.MISSING', 'Idempotency-Key header is required.');
    }
    const body = (await request.json()) as CreateBranchPayload;
    if (mockBranchRows.some((b) => (b.branchCode ?? '').toUpperCase() === body.code.toUpperCase())) {
      return fail(StatusCodes.CONFLICT, 'GYMS.BRANCH.DUPLICATE_CODE', `A branch with code "${body.code}" already exists in this gym.`);
    }
    const created: Branch = {
      id: globalThis.crypto.randomUUID(),
      name: body.name,
      branchCode: body.code.toUpperCase(),
      gstNumber: body.gstNumber ?? undefined,
      address: body.address ?? undefined,
      city: body.city ?? undefined,
      state: body.state ?? undefined,
      location: [body.city, body.state].filter(Boolean).join(', ') || body.address || '',
      timezone: body.timezone ?? 'Asia/Kolkata',
      isPrimary: Boolean(body.isPrimary),
      contactPhone: body.phone ?? undefined,
      contactEmail: body.email ?? undefined,
      openingTime: body.openingTime ?? undefined,
      closingTime: body.closingTime ?? undefined,
      maxCapacity: body.maxCapacity ?? undefined,
      currentOccupancy: 0,
      currency: body.currency ?? 'INR',
      status: 'active',
      revenue: 0,
      expenses: 0,
      studentsCount: 0,
      staffCount: 0,
    };
    mockBranchRows = body.isPrimary ? [...mockBranchRows.map((b) => ({ ...b, isPrimary: false })), created] : [...mockBranchRows, created];
    return HttpResponse.json({ success: true, message: 'Branch created successfully.', data: created, requestId: globalThis.crypto.randomUUID() }, { status: StatusCodes.CREATED });
  }),

  http.patch(`*${ADMIN_GYMS_BRANCHES_DIRECTORY_API.statusPattern}`, async ({ params, request }) => {
    if (!request.headers.get('Idempotency-Key')) {
      return fail(StatusCodes.BAD_REQUEST, 'IDEMPOTENCY.KEY.MISSING', 'Idempotency-Key header is required.');
    }
    const branchId = String(params.branchId);
    const body = (await request.json()) as UpdateBranchStatusPayload;
    const target = mockBranchRows.find((b) => b.id === branchId);
    if (!target) return fail(StatusCodes.NOT_FOUND, 'GYMS.BRANCH.NOT_FOUND', 'Branch not found.');
    const nextStatus = body.status === 'ACTIVE' ? 'active' : 'inactive';
    if (target.status === nextStatus) return fail(StatusCodes.CONFLICT, 'GYMS.BRANCH.INVALID_STATUS_TRANSITION', `Branch is already ${body.status}.`);
    const activeCount = mockBranchRows.filter((b) => b.status === 'active').length;
    if (nextStatus === 'inactive' && activeCount <= 1) return fail(StatusCodes.CONFLICT, 'GYMS.BRANCH.LAST_ACTIVE_BRANCH', 'Cannot deactivate the last active branch of the gym.');
    const updated: Branch = { ...target, status: nextStatus };
    mockBranchRows = mockBranchRows.map((b) => (b.id === branchId ? updated : b));
    return HttpResponse.json({ success: true, message: 'Branch status updated successfully.', data: updated, requestId: globalThis.crypto.randomUUID() });
  }),

  http.patch(`*${ADMIN_GYMS_BRANCHES_DIRECTORY_API.detailPattern}`, async ({ params, request }) => {
    if (!request.headers.get('Idempotency-Key')) {
      return fail(StatusCodes.BAD_REQUEST, 'IDEMPOTENCY.KEY.MISSING', 'Idempotency-Key header is required.');
    }
    const branchId = String(params.branchId);
    const body = (await request.json()) as UpdateBranchPayload;
    const target = mockBranchRows.find((b) => b.id === branchId);
    if (!target) return fail(StatusCodes.NOT_FOUND, 'GYMS.BRANCH.NOT_FOUND', 'Branch not found.');
    const updated: Branch = {
      ...target,
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.code !== undefined ? { branchCode: body.code.toUpperCase() } : {}),
      ...(body.gstNumber !== undefined ? { gstNumber: body.gstNumber ?? undefined } : {}),
      ...(body.phone !== undefined ? { contactPhone: body.phone ?? undefined } : {}),
      ...(body.email !== undefined ? { contactEmail: body.email ?? undefined } : {}),
      ...(body.address !== undefined ? { address: body.address ?? undefined } : {}),
      ...(body.city !== undefined ? { city: body.city ?? undefined } : {}),
      ...(body.state !== undefined ? { state: body.state ?? undefined } : {}),
      ...(body.openingTime !== undefined ? { openingTime: body.openingTime ?? undefined } : {}),
      ...(body.closingTime !== undefined ? { closingTime: body.closingTime ?? undefined } : {}),
      ...(body.maxCapacity !== undefined ? { maxCapacity: body.maxCapacity ?? undefined } : {}),
      ...(body.timezone !== undefined ? { timezone: body.timezone } : {}),
      ...(body.isPrimary !== undefined ? { isPrimary: body.isPrimary } : {}),
    };
    updated.location = [updated.city, updated.state].filter(Boolean).join(', ') || updated.address || target.location;
    mockBranchRows = body.isPrimary ? mockBranchRows.map((b) => (b.id === branchId ? updated : { ...b, isPrimary: false })) : mockBranchRows.map((b) => (b.id === branchId ? updated : b));
    return HttpResponse.json({ success: true, message: 'Branch updated successfully.', data: updated, requestId: globalThis.crypto.randomUUID() });
  }),
];
