import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import TrainerMembersTrainerNotesMain from '@/app/frontend_trainer/trainer_members/members_trainer_notes/components/TrainerMembersTrainerNotesMain';
import {
  resetTrainerNotesMocks,
  trainerNotesMockHandlers,
} from '@/app/frontend_trainer/trainer_members/members_trainer_notes/mocks/TrainerMembersTrainerNotesHandlers';
import enMessages from '@/app/frontend_trainer/trainer_members/members_trainer_notes/locales/trainer_members_trainer_notes_en.json';

const navigationState = vi.hoisted(() => ({
  search: 'id=MEM-001',
  push: vi.fn((nextUrl: string) => {
    const idx = nextUrl.indexOf('?');
    navigationState.search = idx >= 0 ? nextUrl.slice(idx + 1) : '';
  }),
  replace: vi.fn((nextUrl: string) => {
    const idx = nextUrl.indexOf('?');
    navigationState.search = idx >= 0 ? nextUrl.slice(idx + 1) : '';
  }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigationState.push, replace: navigationState.replace }),
  useSearchParams: () => new URLSearchParams(navigationState.search),
}));
vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in enMessages
      ? enMessages[ns as keyof typeof enMessages]
      : enMessages.TRAINER_MEMBERS) as Record<string, string>;
    let text = dict[key] ?? key;
    if (values) {
      for (const [k, v] of Object.entries(values)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  },
}));

const defaultHandlers = [
  ...trainerNotesMockHandlers,
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
];
const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  resetTrainerNotesMocks();
  navigationState.search = 'id=MEM-001';
  navigationState.push.mockClear();
  navigationState.replace.mockClear();
});
afterAll(() => server.close());

function renderNotesScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerMembersTrainerNotesMain />
    </QueryClientProvider>,
  );
}

describe('Trainer members_trainer_notes MSW behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads member selector options, creates, edits, searches, and deletes notes with Idempotency-Key', async () => {
    const capturedKeys: { method: string; key: string }[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method !== 'GET') {
        capturedKeys.push({ method: request.method, key: request.headers.get('Idempotency-Key') ?? '' });
      }
    });

    renderNotesScreen();
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    expect(screen.getByText('No notes have been added for this member yet.')).toBeInTheDocument();

    // Add note via form
    const draftInput = screen.getByLabelText('Add Note');
    fireEvent.change(draftInput, { target: { value: 'Maintain neutral spine on squats' } });
    fireEvent.click(screen.getByTestId('trainer_notes-save-button'));

    expect(await screen.findByText('Maintain neutral spine on squats')).toBeInTheDocument();
    expect(capturedKeys[0]).toMatchObject({ method: 'POST' });
    expect(capturedKeys[0]?.key).not.toBe('');

    // Inline edit note
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const editBox = screen.getByDisplayValue('Maintain neutral spine on squats');
    fireEvent.change(editBox, { target: { value: 'Increase pause duration at bottom' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(await screen.findByText('Increase pause duration at bottom', { selector: 'p' })).toBeInTheDocument();
    expect(capturedKeys.some((entry) => entry.method === 'PATCH' && entry.key.length > 0)).toBe(true);

    // Search notes cleanly
    const searchInput = screen.getByLabelText('Search trainer notes');
    fireEvent.change(searchInput, { target: { value: 'nonexistent-query' } });
    expect(screen.getByText('No matching notes found.')).toBeInTheDocument();
    const clearButton = screen.getAllByRole('button', { name: 'Clear Search' })[0];
    expect(clearButton).toBeDefined();
    if (clearButton) fireEvent.click(clearButton);
    expect(screen.getByText('Increase pause duration at bottom')).toBeInTheDocument();

    // Delete note with confirmation dialog
    fireEvent.click(screen.getByRole('button', { name: 'Delete Note' }));
    fireEvent.click(await screen.findByTestId('trainer_notes-confirm-delete-button'));
    await waitFor(() => {
      expect(screen.queryByText('Increase pause duration at bottom')).not.toBeInTheDocument();
    });
    expect(capturedKeys.some((entry) => entry.method === 'DELETE' && entry.key.length > 0)).toBe(true);
  }, 20000);

  it('returns 400 VALIDATION.DTO.FAILED, replays with X-Cache: IDEMPOTENCY_HIT, and 409 on payload mismatch', async () => {
    const invalidRes = await fetch('http://localhost/api/v1/trainer/trainer_members/MEM-001/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'key-invalid-1' },
      body: JSON.stringify({ text: '   ' }),
    });
    expect(invalidRes.status).toBe(StatusCodes.BAD_REQUEST);
    const invalidBody = (await invalidRes.json()) as { errorCode: string; error: string; validationErrors?: unknown[] };
    expect(invalidBody.error).toBe('VALIDATION_ERROR');
    expect(invalidBody.errorCode).toBe('VALIDATION.DTO.FAILED');
    expect(invalidBody.validationErrors?.length).toBe(1);

    const firstRes = await fetch('http://localhost/api/v1/trainer/trainer_members/MEM-001/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'key-replay-1' },
      body: JSON.stringify({ text: 'Consistent cue' }),
    });
    expect(firstRes.status).toBe(StatusCodes.OK);

    const replayRes = await fetch('http://localhost/api/v1/trainer/trainer_members/MEM-001/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'key-replay-1' },
      body: JSON.stringify({ text: 'Consistent cue' }),
    });
    expect(replayRes.status).toBe(StatusCodes.OK);
    expect(replayRes.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const conflictRes = await fetch('http://localhost/api/v1/trainer/trainer_members/MEM-001/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'key-replay-1' },
      body: JSON.stringify({ text: 'Mutated cue' }),
    });
    expect(conflictRes.status).toBe(StatusCodes.CONFLICT);
    const conflictBody = (await conflictRes.json()) as { error: string; errorCode: string };
    expect(conflictBody.error).toBe('CONFLICT');
    expect(conflictBody.errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
  });

  it('retains identical Idempotency-Key when POST note creation fails and is retried', async () => {
    const postKeys: string[] = [];
    let attempt = 0;
    const persistedNotes: { id: string; text: string; date: string }[] = [];

    server.use(
      http.get('*/api/v1/trainer/trainer_members/:id', () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Member fetched',
          data: {
            id: 'MEM-001',
            name: 'Rahul Sharma',
            trainerNotes: [...persistedNotes],
          },
        }),
      ),
      http.post('*/api/v1/trainer/trainer_members/:id/notes', async ({ request }) => {
        attempt += 1;
        postKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Notes service unavailable.',
              data: null,
              error: 'MOCK_HTTP_500',
              errorCode: 'MOCK_HTTP_500',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        persistedNotes.unshift({
          id: 'note-1',
          text: 'Retry safe coaching note',
          date: '2026-12-18T10:00:00.000Z',
        });
        return HttpResponse.json(
          {
            success: true,
            requestId: crypto.randomUUID(),
            message: 'Note saved cleanly.',
            data: {
              id: 'MEM-001',
              name: 'Rahul Sharma',
              trainerNotes: [...persistedNotes],
            },
          },
          { status: StatusCodes.OK },
        );
      }),
    );

    renderNotesScreen();
    await screen.findByText('Rahul Sharma');

    fireEvent.change(screen.getByLabelText('Add Note'), { target: { value: 'Retry safe coaching note' } });
    fireEvent.click(screen.getByTestId('trainer_notes-save-button'));
    expect(await screen.findByRole('alert')).toHaveTextContent('The request could not be completed. Please try again.');
    expect(postKeys).toHaveLength(1);

    fireEvent.click(screen.getByTestId('trainer_notes-save-button'));
    expect(await screen.findByText('Retry safe coaching note')).toBeInTheDocument();
    expect(postKeys).toHaveLength(2);
    expect(postKeys[1]).toBe(postKeys[0]);
  });
});
