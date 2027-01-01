"use client";
// RESPONSIBILITY: Provides the route error boundary for finance_expenses.
// DATA FLOW: Next.js route error → sanitized monitoring adapter → user-friendly recovery UI

import { useEffect } from 'react';
import Link from 'next/link';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { ADMIN_FINANCE_EXPENSES_ROUTES } from '@/app/frontend_admin/admin_finance/finance_expenses/config/admin_finance_expenses.url_config';
import type { AdminFinanceErrorProps } from '@/app/frontend_admin/admin_finance/finance_expenses/types/AdminFinanceExpensesErrorPropsTypes';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesMonitoring';

export default function FinanceError({ error, reset }: AdminFinanceErrorProps) {
  const t = useTranslations();

  // EFFECT: Report sanitized error identity once per route failure without leaking raw stack traces to the UI.
  useEffect(() => {
    logErrorToMonitoring(error, { module: 'finance_expenses', route: ADMIN_FINANCE_EXPENSES_ROUTES.root });
  }, [error]);

  const errorCandidate = error as unknown as { status?: number; statusCode?: number };
  if (errorCandidate.status === StatusCodes.FORBIDDEN || errorCandidate.statusCode === StatusCodes.FORBIDDEN) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-6 sm:p-8 text-center">
        <h2 className="text-2xl font-bold mb-4 text-danger-text">{t('finance.FinanceError.text_1647b9db6c')}</h2>
        <p className="text-secondary mb-6">{t('finance.FinanceError.text_1879a51e18')}</p>
        <Link
          data-testid="admin_finance-error-state"
          href={ADMIN_FINANCE_EXPENSES_ROUTES.dashboard}
          className="inline-flex min-h-11 min-w-11 items-center justify-center px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('finance.FinanceError.text_cdac261089')}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <p className="font-medium text-danger-text">{t('finance.FinanceError.text_2dc9d37464')}</p>
        <p className="text-sm mt-1 text-secondary">{t('finance.FinanceError.text_22b2c820bf')}</p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-4 px-4 py-2 rounded-md font-medium text-on-primary bg-primary hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base min-h-11 min-w-11 motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="admin_finance-error-state-2"
        >
          {t('finance.FinanceError.text_042c862e44')}
        </button>
      </div>
    </div>
  );
}
