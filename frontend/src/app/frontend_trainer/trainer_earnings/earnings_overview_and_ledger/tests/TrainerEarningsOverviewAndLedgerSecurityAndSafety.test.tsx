import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TrainerEarningsApiError } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/api/TrainerEarningsOverviewAndLedgerEarningsApi';
import TrainerEarningsMain from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerEarningsMain';
import TrainerEarningsOverviewAndLedgerSectionErrorBoundary from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerSectionErrorBoundary';
import { TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/config/trainer_earnings_overview_and_ledger.url_config';
import { TrainerEarningsMockHandlers } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/mocks/handlers/TrainerEarningsOverviewAndLedgerEarningsMockHandlers';
import { getTrainerEarningsQueryScope } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerQueryScope';
import { getTrainerEarningsUserSafeError } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerUserSafeError';
import hiMessages from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/locales/trainer_earnings_overview_and_ledger_hi.json';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES.LIST,
  useSearchParams: () => new URLSearchParams('range=custom&startDate=2026-01-01&endDate=2026-12-31'),
}));
vi.mock('next-intl', () => ({
  useLocale: () => 'hi-IN',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in hiMessages
      ? hiMessages[ns as keyof typeof hiMessages]
      : hiMessages.TRAINER_EARNINGS) as Record<string, string>;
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
  ...TrainerEarningsMockHandlers,
];

const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(...defaultHandlers));
afterAll(() => server.close());

describe('TrainerEarningsOverviewAndLedger security, safety, and Hindi parity', () => {
  it('never leaks raw Error.message and maps typed TrainerEarningsApiError safely', () => {
    const fallbacks = {
      network: 'Network fallback',
      timeout: 'Timeout fallback',
      unexpected: 'Unexpected fallback',
    };
    expect(getTrainerEarningsUserSafeError(new Error('DB stack leak'), fallbacks)).toBe('Unexpected fallback');
    expect(
      getTrainerEarningsUserSafeError(new TrainerEarningsApiError('raw', 0, 'NETWORK_ERROR'), fallbacks),
    ).toBe('Network fallback');
    expect(
      getTrainerEarningsUserSafeError(
        new TrainerEarningsApiError('raw', StatusCodes.GATEWAY_TIMEOUT, 'TIMEOUT'),
        fallbacks,
      ),
    ).toBe('Timeout fallback');
    expect(
      getTrainerEarningsUserSafeError(
        new TrainerEarningsApiError('Safe payroll message', StatusCodes.UNPROCESSABLE_ENTITY, 'VALIDATION_ERROR'),
        fallbacks,
      ),
    ).toBe('Safe payroll message');
  });

  it('derives deterministic tenant, branch, and user scopes', () => {
    expect(getTrainerEarningsQueryScope(null)).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
    expect(getTrainerEarningsQueryScope({ id: 'tr-2', tenantId: 't-5', branchId: 'br-3' })).toEqual({
      tenantId: 't-5',
      branchId: 'br-3',
      userId: 'tr-2',
    });
  });

  it('catches section render failures and recovers on retry', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakySection() {
      if (shouldThrow) throw new Error('Ledger boom');
      return <div>Recovered ledger</div>;
    }

    render(
      <TrainerEarningsOverviewAndLedgerSectionErrorBoundary sectionName="Ledger">
        <FlakySection />
      </TrainerEarningsOverviewAndLedgerSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiMessages.TRAINER_EARNINGS.TEXT_EARNINGS_SECTION_ERROR_TITLE);
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: hiMessages.TRAINER_EARNINGS.TEXT_RETRY }));
    expect(screen.getByText('Recovered ledger')).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });

  it('renders live MSW earnings ledger in Hindi without raw translation keys', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerEarningsMain />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('heading', { name: hiMessages.TRAINER_EARNINGS.TEXT_EARNINGS })).toBeInTheDocument();
    expect(await screen.findByTestId('trainer_earnings-earnings-history-row-INV-001')).toBeInTheDocument();
    expect(screen.getByText(hiMessages.TRAINER_EARNINGS.TEXT_UPCOMING_PAYOUTS)).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(/TEXT_EARNINGS|TEXT_UPCOMING_PAYOUTS|TEXT_REQUEST_ADVANCE/);
  });
});
