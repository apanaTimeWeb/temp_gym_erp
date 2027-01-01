import { StatusCodes } from 'http-status-codes';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { TrainerScheduleApi } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/api/TrainerOperationsLeaveRequestsScheduleApi';
import { TRAINER_OPERATIONS_LEAVE_REQUESTS_API } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/config/trainer_operations_leave_requests.url_config';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));
const dto = { startDate: '2026-11-20', endDate: '2026-11-21', reason: 'Family event', leaveType: 'Personal' as const };
const leave = { ...dto, id: 'LR-001', trainerId: 'TR-101', status: 'PENDING' as const, createdAt: '2026-11-01T00:00:00.000Z' };
beforeEach(() => vi.clearAllMocks());

describe('Leave Request owned mutation API', () => {
  it('preserves canonical URL and idempotency header while decoding success response', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'req-leave', message: 'Created', data: leave });
    const result = await TrainerScheduleApi.requestLeave(dto, 'a550b8aa-87a4-42d2-90a8-26602f28f2ec');
    expect(result.data).toMatchObject({ id: 'LR-001' });
    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/trainer/trainer_schedule/leaves',
      expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ 'Idempotency-Key': 'a550b8aa-87a4-42d2-90a8-26602f28f2ec' }) }),
    );
    expect(TRAINER_OPERATIONS_LEAVE_REQUESTS_API.LEAVES).toBe('/api/v1/trainer/trainer_schedule/leaves');
  });

  it('rejects incomplete canonical failure envelope', async () => {
    const incompleteFailure = {
      success: false,
      requestId: 'req-leave',
      message: 'invalid',
      data: null,
      statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
    } as unknown as ApiResponse<unknown>;
    vi.mocked(apiFetch).mockResolvedValue(incompleteFailure);
    await expect(TrainerScheduleApi.requestLeave(dto, 'a550b8aa-87a4-42d2-90a8-26602f28f2ec')).rejects.toThrow();
  });
});
