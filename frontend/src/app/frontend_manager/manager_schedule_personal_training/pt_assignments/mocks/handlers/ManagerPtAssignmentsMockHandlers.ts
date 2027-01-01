import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_PT_ASSIGNMENTS_API } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/config/manager_pt_assignments.url_config';
import { PT_PAYMENT_STATUS_VALUES } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/constants/manager_pt_assignments.constants';
import { MOCK_PT_ASSIGNMENTS, MOCK_PT_KPIS, MOCK_PT_PACKAGES, MOCK_PT_WORKLOAD } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/mocks/fixtures/ManagerPtAssignmentsMockData';
import type { CreatePtAssignmentPayload, PtAssignment } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments.types';

let mockAssignments: PtAssignment[] = structuredClone(MOCK_PT_ASSIGNMENTS);
const idempotentPtMutations = new Map<string, { fingerprint: string; status: number; data: PtAssignment }>();
export let mockAssignmentIdCounter = 1000;

export function resetManagerPtAssignmentsMockState(): void {
  mockAssignments = structuredClone(MOCK_PT_ASSIGNMENTS);
  mockAssignmentIdCounter = 1000;
  idempotentPtMutations.clear();
}

function positiveInteger(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function buildMeta(total: number, page: number, limit: number) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

function addDaysIso(startDate: string, days: number): string {
  const dt = new Date(`${startDate}T00:00:00.000Z`);
  if (Number.isNaN(dt.getTime())) return '2026-12-31';
  dt.setUTCDate(dt.getUTCDate() + Math.max(0, days));
  return dt.toISOString().slice(0, 10);
}

/** PT MSW handlers mirroring BE 201/IDEMPOTENCY_HIT/400/404/409, structuredClone, package lookup & session decrement. */
export const managerPtHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_PT_ASSIGNMENTS_API.KPIS), () =>
    HttpResponse.json({ requestId: crypto.randomUUID(), success: true, message: 'KPIs fetched', data: structuredClone(MOCK_PT_KPIS) }),
  ),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_PT_ASSIGNMENTS_API.WORKLOAD), () =>
    HttpResponse.json({ requestId: crypto.randomUUID(), success: true, message: 'Workload fetched', data: structuredClone(MOCK_PT_WORKLOAD) }),
  ),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_PT_ASSIGNMENTS_API.PACKAGES), () =>
    HttpResponse.json({ requestId: crypto.randomUUID(), success: true, message: 'Packages fetched', data: structuredClone(MOCK_PT_PACKAGES) }),
  ),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_PT_ASSIGNMENTS_API.ASSIGNMENTS), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const page = positiveInteger(url.searchParams.get('page'), 1);
    const limit = Math.min(positiveInteger(url.searchParams.get('limit'), 10), 100);
    const filtered = structuredClone(mockAssignments).filter((a) => !search || `${a.memberName} ${a.trainerName} ${a.packageName}`.toLowerCase().includes(search));
    const start = (page - 1) * limit;
    return HttpResponse.json({
      requestId: crypto.randomUUID(),
      success: true,
      message: 'Assignments fetched',
      data: { assignments: filtered.slice(start, start + limit), total: filtered.length, page, limit },
      meta: buildMeta(filtered.length, page, limit),
    });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_PT_ASSIGNMENTS_API.ASSIGNMENTS), async ({ request }) => {
    let body: CreatePtAssignmentPayload;
    try {
      body = (await request.json()) as CreatePtAssignmentPayload;
    } catch {
      return HttpResponse.json({ success: false, message: 'Malformed JSON payload', data: null, errorCode: 'VALIDATION_ERROR', statusCode: StatusCodes.BAD_REQUEST, requestId: crypto.randomUUID() }, { status: StatusCodes.BAD_REQUEST });
    }
    const key = request.headers.get('Idempotency-Key')?.trim() ?? '';
    const fingerprint = JSON.stringify({ op: 'POST', body });
    if (key) {
      const existing = idempotentPtMutations.get(key);
      if (existing) {
        if (existing.fingerprint !== fingerprint) {
          return HttpResponse.json({ success: false, message: 'Idempotency key conflict', data: null, errorCode: 'IDEMPOTENCY_CONFLICT', statusCode: StatusCodes.CONFLICT, requestId: crypto.randomUUID() }, { status: StatusCodes.CONFLICT });
        }
        return HttpResponse.json({ requestId: crypto.randomUUID(), success: true, message: 'Trainer assigned successfully!', data: structuredClone(existing.data) }, { status: existing.status, headers: { 'X-Cache': 'IDEMPOTENCY_HIT' } });
      }
    }
    const pkg = MOCK_PT_PACKAGES.find((p) => p.id === body.packageId);
    const trainer = MOCK_PT_WORKLOAD.find((t) => t.trainerId === body.trainerId);
    const sessions = pkg?.sessionCount ?? 12;
    const newAssignment: PtAssignment = {
      id: `asg-new-${mockAssignmentIdCounter++}`,
      memberId: body.memberId,
      memberName: 'New Member',
      trainerId: body.trainerId,
      trainerName: trainer?.trainerName ?? 'Assigned Trainer',
      packageId: body.packageId,
      packageName: pkg?.name ?? 'Assigned Package',
      totalSessions: sessions,
      completedSessions: 0,
      sessionsRemaining: sessions,
      startDate: body.startDate,
      endDate: addDaysIso(body.startDate, pkg?.durationDays ?? 30),
      paymentStatus: PT_PAYMENT_STATUS_VALUES[2],
      amountPaid: 0,
      totalAmount: pkg?.price ?? 0,
    };
    mockAssignments = [newAssignment, ...mockAssignments];
    if (key) idempotentPtMutations.set(key, { fingerprint, status: StatusCodes.CREATED, data: structuredClone(newAssignment) });
    return HttpResponse.json({ requestId: crypto.randomUUID(), success: true, message: 'Trainer assigned successfully!', data: structuredClone(newAssignment) }, { status: StatusCodes.CREATED });
  }),

  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_PT_ASSIGNMENTS_API.ASSIGNMENTS}/:id/complete-session`), ({ request, params }) => {
    const id = String(params.id);
    const key = request.headers.get('Idempotency-Key')?.trim() ?? '';
    const fingerprint = JSON.stringify({ op: 'COMPLETE_SESSION', id });
    if (key) {
      const existing = idempotentPtMutations.get(key);
      if (existing) {
        if (existing.fingerprint !== fingerprint) {
          return HttpResponse.json({ success: false, message: 'Idempotency key conflict', data: null, errorCode: 'IDEMPOTENCY_CONFLICT', statusCode: StatusCodes.CONFLICT, requestId: crypto.randomUUID() }, { status: StatusCodes.CONFLICT });
        }
        return HttpResponse.json({ requestId: crypto.randomUUID(), success: true, message: 'Session marked as complete.', data: structuredClone(existing.data) }, { status: existing.status, headers: { 'X-Cache': 'IDEMPOTENCY_HIT' } });
      }
    }
    const idx = mockAssignments.findIndex((a) => a.id === id);
    if (idx === -1) return HttpResponse.json({ success: false, message: 'Not found', data: null, errorCode: 'NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: crypto.randomUUID() }, { status: StatusCodes.NOT_FOUND });
    const assignment = mockAssignments[idx]!;
    if (assignment.sessionsRemaining <= 0) {
      return HttpResponse.json({ success: false, message: 'No remaining sessions left on this PT assignment.', data: null, errorCode: 'PT.ASSIGNMENT.NO_SESSIONS_REMAINING', statusCode: StatusCodes.CONFLICT, requestId: crypto.randomUUID() }, { status: StatusCodes.CONFLICT });
    }
    const updated: PtAssignment = {
      ...assignment,
      completedSessions: Math.min(assignment.completedSessions + 1, assignment.totalSessions),
      sessionsRemaining: Math.max(0, assignment.sessionsRemaining - 1),
    };
    mockAssignments[idx] = updated;
    if (key) idempotentPtMutations.set(key, { fingerprint, status: StatusCodes.OK, data: structuredClone(updated) });
    return HttpResponse.json({ requestId: crypto.randomUUID(), success: true, message: 'Session marked as complete.', data: structuredClone(updated) });
  }),
];
