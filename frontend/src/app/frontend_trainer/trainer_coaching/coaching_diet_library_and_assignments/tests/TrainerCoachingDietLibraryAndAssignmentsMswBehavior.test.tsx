import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import TrainerLibraryMain from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsMain';
import {
  resetTrainerLibraryMockState,
  TrainerLibraryMockHandlers,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/mocks/handlers/TrainerCoachingDietLibraryAndAssignmentsMockHandlers';
import enMessages from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/locales/coaching_diet_library_and_assignments_en.json';

const navigationState = vi.hoisted(() => ({
  search: '',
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
  useRouter: () => ({ replace: navigationState.replace }),
  usePathname: () => '/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments',
  useSearchParams: () => new URLSearchParams(navigationState.search),
}));
vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in enMessages
      ? enMessages[ns as keyof typeof enMessages]
      : enMessages.TRAINER_LIBRARY) as Record<string, string>;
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
  http.get('*/frontend_auth/auth/token', () =>
    HttpResponse.json({ authenticated: false, user: null }, { status: StatusCodes.UNAUTHORIZED }),
  ),
  ...TrainerLibraryMockHandlers,
];

const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  resetTrainerLibraryMockState();
  navigationState.search = '';
  navigationState.replace.mockClear();
});
afterAll(() => server.close());

function renderDietLibrary() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerLibraryMain />
    </QueryClientProvider>,
  );
}

describe('coaching_diet_library_and_assignments MSW behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads diet plans, opens details, creates a custom plan, and requests deletion with Idempotency-Key', async () => {
    const capturedRequests: { method: string; url: string; key: string }[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method !== 'GET') {
        capturedRequests.push({
          method: request.method,
          url: request.url,
          key: request.headers.get('Idempotency-Key') ?? '',
        });
      }
    });

    renderDietLibrary();
    expect(await screen.findByText('Lean Protein Plan')).toBeInTheDocument();

    // Create custom diet plan (create defaults are clean/empty per Rule 3B.1)
    fireEvent.click(screen.getByTestId('trainer_library-trainerlibrarytabs-button-create'));
    fireEvent.change(screen.getByLabelText('Plan Name *'), {
      target: { value: 'Competition Prep Cut' },
    });
    fireEvent.change(screen.getByLabelText('Calories (kcal) *'), {
      target: { value: '2100' },
    });
    fireEvent.change(screen.getByLabelText('Protein (g) *'), {
      target: { value: '180' },
    });
    fireEvent.change(screen.getByLabelText('Carbs (g) *'), {
      target: { value: '200' },
    });
    fireEvent.change(screen.getByLabelText('Fats (g) *'), {
      target: { value: '60' },
    });
    fireEvent.change(screen.getByLabelText('e.g., Afternoon Snack / Pre-Workout'), {
      target: { value: 'Post-Workout Meal' },
    });
    const submitBtns = screen.getAllByRole('button', { name: 'Create Diet Plan' });
    fireEvent.click(submitBtns[submitBtns.length - 1]!);

    expect(await screen.findByText('Competition Prep Cut')).toBeInTheDocument();
    expect(capturedRequests[0]).toMatchObject({ method: 'POST' });
    expect(capturedRequests[0]!.url).toContain('/api/v1/trainer/trainer_library/diet-plans');
    expect(capturedRequests[0]!.key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

    // Open created plan details -> Request Deletion
    fireEvent.click(screen.getByTestId('trainer_library-diet-grid-plan-diet-4'));
    fireEvent.click(await screen.findByTestId('trainer_library-trainerlibrarydietmodal-button-request-delete'));
    fireEvent.change(screen.getByLabelText('Reason for Deletion'), {
      target: { value: 'Replaced by seasonal protocol' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send Request to Manager' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(
      capturedRequests.some(
        (r) =>
          r.method === 'POST' &&
          r.url.includes('/api/v1/trainer/trainer_library/diet-plans/') &&
          r.url.includes('/request-deletion') &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(r.key),
      ),
    ).toBe(true);
  });

  it('retains identical UUIDv4 Idempotency-Key on retry when diet assignment fails then succeeds', async () => {
    const patchKeys: string[] = [];
    const patchUrls: string[] = [];
    let attempt = 0;

    server.use(
      http.patch('*/api/v1/trainer/trainer_library/assigned-members/:memberId/diet', async ({ request }) => {
        attempt += 1;
        patchUrls.push(request.url);
        patchKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Temporary assignment error.',
              data: null,
              error: 'Internal Server Error',
              errorCode: 'MOCK_HTTP_500',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Diet plan assigned.',
          data: { id: 'member-001', name: 'John Doe', assignedDietPlanId: 'diet-001' },
        });
      }),
    );

    renderDietLibrary();
    fireEvent.click(await screen.findByTestId('trainer_library-diet-grid-plan-diet-001'));
    fireEvent.click(await screen.findByTestId('trainer_library-trainerlibrarydietmodal-button_1'));

    const checkboxes = await screen.findAllByRole('checkbox');
    fireEvent.click(checkboxes[0]!);
    fireEvent.click(screen.getByTestId('trainer_library-trainerlibraryassignmodal-button_4'));

    await waitFor(() => expect(patchKeys).toHaveLength(1));
    expect(await screen.findByTestId('trainer_library-library-assign_modal_control')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('trainer_library-trainerlibraryassignmodal-button_4'));
    await waitFor(() => expect(screen.queryByTestId('trainer_library-assign-modal')).toBeNull());
    expect(patchKeys).toHaveLength(2);
    expect(patchKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(patchKeys[1]).toBe(patchKeys[0]);
    expect(patchUrls[0]).toContain('/api/v1/trainer/trainer_library/assigned-members/');
  });

  it('rotates Idempotency-Key when diet form payload is edited after a failed save', async () => {
    const postKeys: string[] = [];
    let attempt = 0;

    server.use(
      http.post('*/api/v1/trainer/trainer_library/diet-plans', async ({ request }) => {
        attempt += 1;
        postKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Temporary save error.',
              data: null,
              error: 'Internal Server Error',
              errorCode: 'MOCK_HTTP_500',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            success: true,
            requestId: crypto.randomUUID(),
            message: 'Diet plan created.',
            data: { id: 'diet-retry-1', ...body, isActive: true },
          },
          { status: StatusCodes.CREATED },
        );
      }),
    );

    renderDietLibrary();
    expect(await screen.findByText('Lean Protein Plan')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('trainer_library-trainerlibrarytabs-button-create'));
    fireEvent.change(screen.getByLabelText('Plan Name *'), { target: { value: 'Retry Plan V1' } });
    fireEvent.change(screen.getByLabelText('Calories (kcal) *'), { target: { value: '2000' } });
    fireEvent.change(screen.getByLabelText('Protein (g) *'), { target: { value: '150' } });
    fireEvent.change(screen.getByLabelText('Carbs (g) *'), { target: { value: '200' } });
    fireEvent.change(screen.getByLabelText('Fats (g) *'), { target: { value: '60' } });
    fireEvent.change(screen.getByLabelText('e.g., Afternoon Snack / Pre-Workout'), { target: { value: 'Meal 1' } });

    const submitBtns = screen.getAllByRole('button', { name: 'Create Diet Plan' });
    fireEvent.click(submitBtns[submitBtns.length - 1]!);
    await waitFor(() => expect(postKeys).toHaveLength(1));

    // Edit payload before retrying -> must rotate key to avoid 409 payload mismatch
    fireEvent.change(screen.getByLabelText('Plan Name *'), { target: { value: 'Retry Plan V2' } });
    const retryBtns = screen.getAllByRole('button', { name: 'Create Diet Plan' });
    fireEvent.click(retryBtns[retryBtns.length - 1]!);
    await waitFor(() => expect(postKeys).toHaveLength(2));
    expect(postKeys[1]).not.toBe(postKeys[0]);
    expect(postKeys[1]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('returns 201 on create, X-Cache replay hit on identical retry, and 409 on mismatched payload', async () => {
    const key = crypto.randomUUID();
    const payload = { name: 'Replay Diet', goal: 'Weight Loss', calories: 1900, protein: 140, carbs: 180, fats: 55, meals: [{ name: 'Lunch' }] };

    const first = await fetch('http://localhost/api/v1/trainer/trainer_library/diet-plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    expect(first.status).toBe(StatusCodes.CREATED);

    const replay = await fetch('http://localhost/api/v1/trainer/trainer_library/diet-plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    expect(replay.status).toBe(StatusCodes.CREATED);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const conflict = await fetch('http://localhost/api/v1/trainer/trainer_library/diet-plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify({ ...payload, name: 'Different Payload' }),
    });
    expect(conflict.status).toBe(StatusCodes.CONFLICT);
    const conflictBody = (await conflict.json()) as { errorCode: string };
    expect(conflictBody.errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
  });
});
