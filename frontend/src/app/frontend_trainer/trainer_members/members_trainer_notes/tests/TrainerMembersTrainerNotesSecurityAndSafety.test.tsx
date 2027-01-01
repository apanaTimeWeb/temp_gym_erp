import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import TrainerMembersTrainerNotesMain from '@/app/frontend_trainer/trainer_members/members_trainer_notes/components/TrainerMembersTrainerNotesMain';
import TrainerMembersTrainerNotesSectionErrorBoundary from '@/app/frontend_trainer/trainer_members/members_trainer_notes/components/TrainerMembersTrainerNotesSectionErrorBoundary';
import {
  resetTrainerNotesMocks,
  trainerNotesMockHandlers,
} from '@/app/frontend_trainer/trainer_members/members_trainer_notes/mocks/TrainerMembersTrainerNotesHandlers';
import { sanitizeTrainerNoteCsvCell } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/utils/TrainerMembersTrainerNotesHelpers';
import { getTrainerMembersTrainerNotesQueryScope } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/utils/TrainerMembersTrainerNotesQueryScope';
import hiMessages from '@/app/frontend_trainer/trainer_members/members_trainer_notes/locales/trainer_members_trainer_notes_hi.json';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams('id=MEM-001'),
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
  ...trainerNotesMockHandlers,
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
];
const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  resetTrainerNotesMocks();
});
afterAll(() => server.close());

describe('TrainerMembersTrainerNotes security, safety, and Hindi parity', () => {
  it('neutralizes formula-injection prefixes in CSV cells', () => {
    expect(sanitizeTrainerNoteCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(sanitizeTrainerNoteCsvCell('+cmd|calc')).toBe('"\'+cmd|calc"');
    expect(sanitizeTrainerNoteCsvCell('-10')).toBe('"\'-10"');
    expect(sanitizeTrainerNoteCsvCell('@alert')).toBe('"\'@alert"');
    expect(sanitizeTrainerNoteCsvCell('Safe "quoted" note')).toBe('"Safe ""quoted"" note"');
  });

  it('derives deterministic tenant, branch, and user scopes', () => {
    expect(getTrainerMembersTrainerNotesQueryScope(null)).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
    expect(getTrainerMembersTrainerNotesQueryScope({ id: 'tr-1', tenantId: 't-3', branchId: 'br-4' })).toEqual({
      tenantId: 't-3',
      branchId: 'br-4',
      userId: 'tr-1',
    });
  });

  it('keeps Save Note clickable when empty and focuses invalid field on submit', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerMembersTrainerNotesMain />
      </QueryClientProvider>,
    );

    const saveBtn = await screen.findByTestId('trainer_notes-save-button');
    expect(saveBtn).toBeEnabled();
    fireEvent.click(saveBtn);

    const textarea = screen.getByLabelText(hiMessages.TRAINER_MEMBERS.TEXT_ADD_NOTE);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveFocus();
  });

  it('catches section render failures and recovers on retry', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakyNotesSection() {
      if (shouldThrow) throw new Error('Notes boom');
      return <div>Recovered notes</div>;
    }

    render(
      <TrainerMembersTrainerNotesSectionErrorBoundary sectionName="Notes">
        <FlakyNotesSection />
      </TrainerMembersTrainerNotesSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiMessages.TRAINER_MEMBERS.TEXT_NOTES_SECTION_ERROR_TITLE);
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: hiMessages.TRAINER_MEMBERS.TEXT_RETRY }));
    expect(screen.getByText('Recovered notes')).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });

  it('renders live MSW notes screen in Hindi without raw translation keys', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerMembersTrainerNotesMain />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('heading', { name: hiMessages.TRAINER_MEMBERS.TEXT_TRAINER_NOTES })).toBeInTheDocument();
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(/TEXT_TRAINER_NOTES|TEXT_NOTES_SECTION_ERROR_TITLE|ERR_NOTE_TOO_LONG/);
  });
});
