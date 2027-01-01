import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import TrainerEarningsMain from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerEarningsMain';
import {
  TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_API,
  TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES,
} from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/config/trainer_earnings_overview_and_ledger.url_config';
import { TRAINER_EARNINGS_MOCK_EARNINGS_DATA } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/mocks/fixtures/TrainerEarningsOverviewAndLedgerEarningsMockData';
import { TrainerEarningsMockHandlers } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/mocks/handlers/TrainerEarningsOverviewAndLedgerEarningsMockHandlers';
import { createTrainerEarningsEarningsOverviewAndLedgerScenarioRegistry } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/mocks/scenarios/trainer_earnings_earnings_overview_and_ledger.scenarios';
import enMessages from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/locales/trainer_earnings_overview_and_ledger_en.json';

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
  usePathname: () => TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES.LIST,
  useSearchParams: () => new URLSearchParams(navigationState.search),
}));
vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in enMessages
      ? enMessages[ns as keyof typeof enMessages]
      : enMessages.TRAINER_EARNINGS) as Record<string, string>;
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
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  navigationState.search = '';
  navigationState.replace.mockClear();
});
afterAll(() => server.close());

function renderEarningsScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerEarningsMain />
    </QueryClientProvider>
  );
}

describe('Trainer earnings_overview_and_ledger MSW behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigationState.search = 'range=custom&startDate=2026-01-01&endDate=2026-12-31';
  });

  it('loads KPIs, pending payouts, and ledger entries from live MSW endpoint without fake fallbacks', async () => {
    renderEarningsScreen();
    expect(screen.getByTestId('trainer_earnings-main-loading-state')).toBeInTheDocument();

    expect(await screen.findByTestId('trainer_earnings-earnings-history-row-INV-001')).toHaveTextContent('August PT Commission');
    expect(screen.getByTestId('trainer_earnings-earnings-history-row-BON-001')).toHaveTextContent('Performance Bonus Q2');

    // Open Payslip modal and confirm real empty dash fallback when no authenticated session profile exists
    fireEvent.click(screen.getByTestId('trainer_earnings-view-payslip-INV-001'));
    const payslipModal = await screen.findByTestId('trainer_earnings-payslip-modal');
    expect(payslipModal).toHaveTextContent('INV-2026-001');
    expect(payslipModal).not.toHaveTextContent('Personal Trainer');
    expect(payslipModal).not.toHaveTextContent('TRN-001');

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByTestId('trainer_earnings-payslip-modal')).not.toBeInTheDocument();
    });
  });

  it('applies type filtering via URL params against live MSW handler', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <TrainerEarningsMain />
      </QueryClientProvider>
    );
    expect(await screen.findByTestId('trainer_earnings-earnings-history-row-INV-001')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('trainer_earnings-filter-type'), { target: { value: 'Bonus' } });
    expect(navigationState.replace).toHaveBeenCalled();

    rerender(
      <QueryClientProvider client={queryClient}>
        <TrainerEarningsMain />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('trainer_earnings-earnings-history-row-BON-001')).toBeInTheDocument();
      expect(screen.queryByTestId('trainer_earnings-earnings-history-row-INV-001')).not.toBeInTheDocument();
    });
  });

  it('validates advance request via RHF+Zod (noValidate), preserves Idempotency-Key across retry, and rotates after success', async () => {
    const capturedKeys: string[] = [];
    let attempt = 0;

    server.use(
      http.post(`*${TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_API.ADVANCE_REQUEST}`, async ({ request }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Temporary payroll service unavailable.',
              data: null,
              error: 'MOCK_HTTP_500',
              errorCode: 'MOCK_HTTP_500',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR }
          );
        }
        return HttpResponse.json(
          {
            success: true,
            requestId: crypto.randomUUID(),
            message: 'Advance request received cleanly.',
            data: null,
          },
          { status: StatusCodes.OK }
        );
      })
    );

    renderEarningsScreen();
    const requestBtn = await screen.findByTestId('trainer_earnings-request-advance-button');
    fireEvent.click(requestBtn);

    const modal = await screen.findByTestId('trainer_earnings-advance-modal');
    const form = modal.querySelector('form');
    expect(form).toHaveAttribute('novalidate');

    // Invalid empty reason -> Zod error shown and focus moves to invalid field
    fireEvent.click(screen.getByTestId('trainer_earnings-advance-submit-button'));
    expect(await screen.findByText('Please enter a brief reason for your advance request.')).toBeInTheDocument();
    expect(screen.getByTestId('trainer_earnings-advance-reason-input')).toHaveFocus();
    expect(capturedKeys).toHaveLength(0);

    // Fill valid reason -> first submission returns 500, second retry must send identical Idempotency-Key
    fireEvent.change(screen.getByTestId('trainer_earnings-advance-reason-input'), {
      target: { value: 'Medical equipment purchase reimbursement' },
    });
    fireEvent.click(screen.getByTestId('trainer_earnings-advance-submit-button'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Temporary payroll service unavailable.');
    expect(capturedKeys).toHaveLength(1);
    expect(capturedKeys[0]).not.toBe('');

    fireEvent.click(screen.getByTestId('trainer_earnings-advance-submit-button'));
    expect(await screen.findByRole('status')).toHaveTextContent('Advance request received cleanly.');
    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(capturedKeys[1]).toBe(capturedKeys[0]);

    // Subsequent distinct submission must rotate to a new Idempotency-Key
    fireEvent.change(screen.getByTestId('trainer_earnings-advance-reason-input'), {
      target: { value: 'Follow-up training certification fee' },
    });
    fireEvent.click(screen.getByTestId('trainer_earnings-advance-submit-button'));
    await waitFor(() => {
      expect(capturedKeys).toHaveLength(3);
    });
    expect(capturedKeys[2]).not.toBe(capturedKeys[1]);
  });

  it('renders error alert and recovers cleanly when Retry is clicked', async () => {
    const scenarios = createTrainerEarningsEarningsOverviewAndLedgerScenarioRegistry(
      `*${TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_API.DATA}`,
      { ...TRAINER_EARNINGS_MOCK_EARNINGS_DATA, historyTotal: 10, historyPage: 1, historyLimit: 10 }
    );
    server.use(scenarios.SERVER_500_ERROR);

    renderEarningsScreen();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load earnings right now. Please retry.');

    server.resetHandlers(...defaultHandlers);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByTestId('trainer_earnings-earnings-history-row-INV-001')).toBeInTheDocument();
  });
});
