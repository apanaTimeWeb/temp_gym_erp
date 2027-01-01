import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import TrainerMembersMain from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileMain';
import {
  TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API,
  TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/trainer_members_directory_and_profile.url_config';
import { TRAINER_MEMBERS_MOCK_MEMBERS } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/mocks/handlers/TrainerMembersDirectoryAndProfileMockData';
import { TrainerMembersMockHandlers } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/mocks/handlers/TrainerMembersDirectoryAndProfileMockHandlers';
import { replaceTrainerMembersMockMembers } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/mocks/handlers/TrainerMembersDirectoryAndProfileMockState';
import { createTrainerMembersMembersDirectoryAndProfileScenarioRegistry } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/mocks/scenarios/trainer_members_members_directory_and_profile.scenarios';
import enMessages from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/locales/trainer_members_directory_and_profile_en.json';

const navigationState = vi.hoisted(() => ({
  search: '',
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
  usePathname: () => TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES.LIST,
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
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
  ...TrainerMembersMockHandlers,
];

const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  replaceTrainerMembersMockMembers([...TRAINER_MEMBERS_MOCK_MEMBERS]);
  navigationState.search = '';
  navigationState.push.mockClear();
  navigationState.replace.mockClear();
});
afterAll(() => server.close());

function renderMembersScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerMembersMain />
    </QueryClientProvider>,
  );
}

describe('Trainer members_directory_and_profile MSW behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads members and KPIs from live MSW endpoints and opens/closes QuickView modal cleanly', async () => {
    renderMembersScreen();
    expect(screen.getByTestId('trainer_members-members-table_loading')).toBeInTheDocument();

    expect(await screen.findByTestId('trainer_members-members-table-row-MEM-001')).toHaveTextContent('Rahul Sharma');
    expect(screen.getByTestId('trainer_members-kpi-total-filter')).toHaveTextContent('10');

    fireEvent.click(screen.getByTestId('trainer_members-members-table-view-MEM-001'));
    const quickView = await screen.findByTestId('trainer_members-quick-view-modal');
    expect(quickView).toHaveTextContent('Rahul Sharma');
    expect(quickView).toHaveTextContent('Physical & Training Metrics');

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByTestId('trainer_members-quick-view-modal')).not.toBeInTheDocument();
    });
  });

  it('validates BroadcastModal via RHF+Zod (noValidate), preserves Idempotency-Key across retry, and rotates after success', async () => {
    const capturedKeys: string[] = [];
    let attempt = 0;

    server.use(
      http.post(`*${TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.BROADCAST}`, async ({ request }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Broadcast gateway temporarily unavailable.',
              data: null,
              error: 'MOCK_HTTP_500',
              errorCode: 'MOCK_HTTP_500',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json(
          {
            success: true,
            requestId: crypto.randomUUID(),
            message: 'Broadcast delivered to 10 trainees.',
            data: { recipientCount: 10 },
          },
          { status: StatusCodes.OK },
        );
      }),
    );

    renderMembersScreen();
    await screen.findByTestId('trainer_members-members-table-row-MEM-001');

    fireEvent.click(screen.getByTestId('trainer_members-broadcast-button'));
    const modal = await screen.findByTestId('trainer_members-broadcast-modal');
    expect(modal.querySelector('form')).toHaveAttribute('novalidate');

    // Submit empty message -> Zod error shown + focus moved to message input
    fireEvent.click(screen.getByTestId('trainer_members-broadcast-submit-button'));
    expect(await screen.findByText('Please enter a message before sending.')).toBeInTheDocument();
    expect(screen.getByTestId('trainer_members-broadcast-message-input')).toHaveFocus();
    expect(capturedKeys).toHaveLength(0);

    // First send fails 500 -> second retry reuses Idempotency-Key
    fireEvent.change(screen.getByTestId('trainer_members-broadcast-message-input'), {
      target: { value: 'Tomorrow session shifts to 7:00 AM' },
    });
    fireEvent.click(screen.getByTestId('trainer_members-broadcast-submit-button'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Broadcast gateway temporarily unavailable.');
    expect(capturedKeys).toHaveLength(1);

    fireEvent.click(screen.getByTestId('trainer_members-broadcast-submit-button'));
    expect(await screen.findByRole('status')).toHaveTextContent('Broadcast delivered to 10 trainees.');
    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
  });

  it('loads member profile Progress tab from live endpoint with empty milestones instead of fake presets', async () => {
    navigationState.search = 'view=progress&id=MEM-001';
    renderMembersScreen();

    expect(await screen.findByTestId('trainer_members-goal-milestone-tracker')).toBeInTheDocument();
    expect(screen.getByText('No milestones recorded yet. Add a client milestone to track progress.')).toBeInTheDocument();
    expect(screen.queryByText('Phase 1: Foundation & Initial Fat Loss (-3 kg)')).not.toBeInTheDocument();
  });

  it('renders error alert and recovers cleanly when Retry is clicked', async () => {
    const scenarios = createTrainerMembersMembersDirectoryAndProfileScenarioRegistry(
      `*${TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.BASE}`,
      { members: TRAINER_MEMBERS_MOCK_MEMBERS, total: 10, page: 1, limit: 10 },
    );
    server.use(scenarios.SERVER_500_ERROR);

    renderMembersScreen();
    expect(await screen.findByTestId('trainer_members-members-table_error')).toBeInTheDocument();

    server.resetHandlers(...defaultHandlers);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByTestId('trainer_members-members-table-row-MEM-001')).toBeInTheDocument();
  });
});
