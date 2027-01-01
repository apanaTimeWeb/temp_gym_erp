import { describe, expect, it, vi, beforeEach } from 'vitest';
import { TrainerMembersTrainerNotesApi } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/api/TrainerMembersTrainerNotesApi';
import { apiFetch } from '@/lib/api';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));
beforeEach(() => vi.resetAllMocks());

describe('trainer notes verified backend contract', () => {
  it('GET selector uses versioned 1:1 notes-members endpoint', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'req-notes-selector',
      message: 'Member options fetched.',
      data: { members: [{ id: 'MEM-001', name: 'Rahul Sharma', status: 'ACTIVE' }] },
    });
    const members = await TrainerMembersTrainerNotesApi.fetchMemberOptions();
    expect(members).toHaveLength(1);
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/trainer/trainer_members/notes-members');
  });

  it('POST uses documented versioned endpoint, only text and supplied idempotency key', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'req-notes-save',
      message: 'Note saved',
      data: { id: 'MEM-001', name: 'Rahul Sharma', trainerNotes: [] },
    });
    await TrainerMembersTrainerNotesApi.add('MEM-001', 'Progress improving', 'uuid-v4-supplied');
    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/trainer/trainer_members/MEM-001/notes',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Idempotency-Key': 'uuid-v4-supplied' },
        body: JSON.stringify({ text: 'Progress improving' }),
      }),
    );
  });

  it('GET encodes member identity and never invents a notes-list endpoint', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'req-notes-detail',
      message: 'OK',
      data: { id: 'MEM-001', name: 'Rahul Sharma', trainerNotes: [] },
    });
    await TrainerMembersTrainerNotesApi.detail('MEM-001');
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/trainer/trainer_members/MEM-001');
  });

  it('PATCH and DELETE forward Idempotency-Key headers cleanly', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'req-notes-mut',
      message: 'OK',
      data: { id: 'MEM-001', name: 'Rahul Sharma', trainerNotes: [] },
    });
    await TrainerMembersTrainerNotesApi.update('MEM-001', 'note-1', 'Updated note', 'patch-idem-key');
    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/trainer/trainer_members/MEM-001/notes/note-1',
      expect.objectContaining({
        method: 'PATCH',
        headers: { 'Idempotency-Key': 'patch-idem-key' },
        body: JSON.stringify({ text: 'Updated note' }),
      }),
    );
    await TrainerMembersTrainerNotesApi.remove('MEM-001', 'note-1', 'delete-idem-key');
    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/trainer/trainer_members/MEM-001/notes/note-1',
      expect.objectContaining({
        method: 'DELETE',
        headers: { 'Idempotency-Key': 'delete-idem-key' },
      }),
    );
  });
});
