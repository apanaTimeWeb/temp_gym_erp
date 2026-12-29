import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TrainerProgressTrackingApiError } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/api/TrainerCoachingIndividualProgressProgressTrackingApi';
import TrainerCoachingIndividualProgressMain from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressMain';
import TrainerCoachingIndividualProgressSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressSectionErrorBoundary';
import { TrainerProgressTrackingBrowseMockHandlers } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/mocks/handlers/TrainerCoachingIndividualProgressProgressTrackingBrowseMockHandlers';
import { TrainerProgressTrackingCreateProgressEntrySchema } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/schemas/TrainerCoachingIndividualProgressProgressTrackingDomainSchemas';
import { sanitizeCsvCell } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressCsvSafety';
import { resolveIndividualProgressQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressQueryScope';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressTrainerInfrastructureUserSafeError';
import enMessages from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/locales/trainer_coaching_individual_progress_tracking_en.json';
import hiMessages from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/locales/trainer_coaching_individual_progress_tracking_hi.json';

const localeState = vi.hoisted(() => ({ current: 'en' as 'en' | 'hi', search: 'view=individual' }));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/frontend_trainer/trainer_coaching/coaching_individual_progress',
  useSearchParams: () => new URLSearchParams(localeState.search),
}));
vi.mock('next-intl', () => ({
  useLocale: () => localeState.current,
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const bundle = localeState.current === 'hi' ? hiMessages : enMessages;
    const dict = (ns && ns in bundle
      ? bundle[ns as keyof typeof bundle]
      : bundle.TRAINER_PROGRESS_TRACKING) as Record<string, string>;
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
  ...TrainerProgressTrackingBrowseMockHandlers,
];

const server = setupServer(...defaultHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  localeState.current = 'en';
  localeState.search = 'view=individual';
});
afterAll(() => server.close());

describe('coaching_individual_progress security and safety regressions', () => {
  it('suppresses raw Error messages and surfaces only typed domain API messages', () => {
    const fallback = 'Safe fallback';
    expect(TrainerInfrastructureUserSafeError(new Error('TypeError: internal failure'), fallback)).toBe(fallback);
    expect(TrainerInfrastructureUserSafeError(new Error('Network dropped'), fallback)).toBe(fallback);
    expect(
      TrainerInfrastructureUserSafeError(
        new TrainerProgressTrackingApiError('Only the trainer who recorded this entry may update it.', 'FORBIDDEN', StatusCodes.FORBIDDEN),
        fallback,
      ),
    ).toBe('Only the trainer who recorded this entry may update it.');
  });

  it('neutralizes spreadsheet formula injection in CSV exports', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(sanitizeCsvCell('+SUM(A1:A2)')).toBe(`"'+SUM(A1:A2)"`);
    expect(sanitizeCsvCell('-1+1')).toBe(`"'-1+1"`);
    expect(sanitizeCsvCell('@alert')).toBe(`"'@alert"`);
    expect(sanitizeCsvCell('Normal "progress" note')).toBe(`"Normal ""progress"" note"`);
  });

  it('returns deterministic tenant/branch/user fallback slots for query scope', () => {
    expect(resolveIndividualProgressQueryScope()).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
  });

  it('enforces notes max length bound in TrainerProgressTrackingCreateProgressEntrySchema', () => {
    const result = TrainerProgressTrackingCreateProgressEntrySchema.safeParse({
      date: '2026-12-10',
      weightKg: 75,
      heightCm: 175,
      notes: 'n'.repeat(1001),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((i) => i.message)).toContain('ERR_NOTES_MAX');
    }
    const badCircumference = TrainerProgressTrackingCreateProgressEntrySchema.safeParse({
      date: '2026-12-10',
      weightKg: 75,
      heightCm: 175,
      chestCm: 5,
      waistCm: 350,
      hipCm: 4,
    });
    expect(badCircumference.success).toBe(false);
    expect(badCircumference.error?.issues.map((i) => i.path[0]).sort()).toEqual(['chestCm', 'hipCm', 'waistCm']);
  });

  it('isolates render errors in SectionErrorBoundary and recovers via Retry', () => {
    let shouldThrow = true;
    const Faulty = () => {
      if (shouldThrow) throw new Error('boom-secret-stack');
      return <div>Recovered progress section</div>;
    };
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <TrainerCoachingIndividualProgressSectionErrorBoundary
        sectionName="progress-table"
        title="Section unavailable"
        description="Please retry."
        retryLabel="Retry"
        onRetry={() => { shouldThrow = false; }}
      >
        <Faulty />
      </TrainerCoachingIndividualProgressSectionErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Section unavailable');
    expect(screen.getByRole('alert')).not.toHaveTextContent('boom-secret-stack');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered progress section')).toBeInTheDocument();
    errorSpy.mockRestore();
  });

  it('renders localized Hindi headings and add button', async () => {
    localeState.current = 'hi';
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerCoachingIndividualProgressMain />
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('heading', { name: hiMessages.TRAINER_PROGRESS_TRACKING.TEXT_INDIVIDUAL })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('trainer-individual-progress-add-entry')).toHaveTextContent(
        hiMessages.TRAINER_PROGRESS_TRACKING.TEXT_ADD_ENTRY,
      );
    });
  });
});
