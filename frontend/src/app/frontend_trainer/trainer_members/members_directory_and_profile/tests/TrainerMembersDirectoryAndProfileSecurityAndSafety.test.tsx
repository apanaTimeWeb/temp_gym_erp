import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TrainerMembersApiError } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/api/TrainerMembersDirectoryAndProfileApi';
import TrainerMembersMain from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileMain';
import TrainerMembersDirectoryAndProfileSectionErrorBoundary from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileSectionErrorBoundary';
import { TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/trainer_members_directory_and_profile.url_config';
import { TrainerMembersMockHandlers } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/mocks/handlers/TrainerMembersDirectoryAndProfileMockHandlers';
import { getTrainerMembersQueryScope } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileQueryScope';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileTrainerInfrastructureUserSafeError';
import hiMessages from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/locales/trainer_members_directory_and_profile_hi.json';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES.LIST,
  useSearchParams: () => new URLSearchParams(''),
}));
vi.mock('next-intl', () => ({
  useLocale: () => 'hi-IN',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in hiMessages
      ? hiMessages[ns as keyof typeof hiMessages]
      : hiMessages.TRAINER_MEMBERS) as Record<string, string>;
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
afterEach(() => server.resetHandlers(...defaultHandlers));
afterAll(() => server.close());

describe('TrainerMembersDirectoryAndProfile security, safety, and Hindi parity', () => {
  it('never leaks raw Error.message and only accepts typed TrainerMembersApiError', () => {
    expect(TrainerInfrastructureUserSafeError(new Error('Prisma internal leak'), 'Safe fallback')).toBe('Safe fallback');
    expect(
      TrainerInfrastructureUserSafeError(
        new TrainerMembersApiError('Member cannot be updated right now.', 'CONFLICT', StatusCodes.CONFLICT),
        'Safe fallback',
      ),
    ).toBe('Member cannot be updated right now.');
  });

  it('derives deterministic tenant, branch, and user scopes', () => {
    expect(getTrainerMembersQueryScope(null)).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
    expect(getTrainerMembersQueryScope({ id: 'tr-5', tenantId: 't-2', branchId: 'br-8' })).toEqual({
      tenantId: 't-2',
      branchId: 'br-8',
      userId: 'tr-5',
    });
  });

  it('catches section render failures and recovers on retry', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakyDirectorySection() {
      if (shouldThrow) throw new Error('Directory boom');
      return <div>Recovered members</div>;
    }

    render(
      <TrainerMembersDirectoryAndProfileSectionErrorBoundary sectionName="Members">
        <FlakyDirectorySection />
      </TrainerMembersDirectoryAndProfileSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiMessages.TRAINER_MEMBERS.TEXT_MEMBERS_SECTION_ERROR_TITLE);
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: hiMessages.TRAINER_MEMBERS.TEXT_RETRY }));
    expect(screen.getByText('Recovered members')).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });

  it('renders live MSW member directory in Hindi without raw translation keys', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerMembersMain />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('heading', { name: hiMessages.TRAINER_MEMBERS.TEXT_MEMBERS_PAGE_HEADING })).toBeInTheDocument();
    expect(await screen.findByTestId('trainer_members-members-table-row-MEM-001')).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(/TEXT_MEMBERS_PAGE_HEADING|TEXT_MEMBERS_SECTION_ERROR_TITLE/);
  });
});
