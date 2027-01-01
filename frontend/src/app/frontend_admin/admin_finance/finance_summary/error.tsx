"use client";
// RESPONSIBILITY: Provides the implementation for error.tsx functionality within its module.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_finance/finance_summary/error.tsx)

import { useTranslations } from 'next-intl';
import { ADMIN_FINANCE_SUMMARY_ROUTES } from '@/app/frontend_admin/admin_finance/finance_summary/config/admin_finance_summary.url_config';

import { useEffect } from "react";
import Link from 'next/link';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_summary/utils/AdminFinanceSummaryMonitoring';
import { isForbiddenStatusError } from '@/app/frontend_admin/admin_finance/finance_summary/utils/AdminFinanceSummarySafeError';
import type { AdminFinanceErrorProps } from '@/app/frontend_admin/admin_finance/finance_summary/types/AdminFinanceSummaryErrorPropsTypes';

/**
 * FinanceError renders sanitized route-level error and 403 states for Finance Summary.
 * @remarks Keep this declaration isolated from unrelated business modules and preserve its documented contract.
 */
export default function FinanceError({
  error,
  reset,
}: AdminFinanceErrorProps) {
  const t = useTranslations();

// EFFECT: Synchronizes this component effect with its declared React dependencies in finance_summary/error.tsx.
  useEffect(() => {
    // Log the route-level error once while keeping internal error details out of the UI.
    logErrorToMonitoring(error, { module: 'finance_summary' });
  }, [error]);

  if (isForbiddenStatusError(error)) {
    return (
      <div className="min-h-full flex flex-col items-center justify-center p-8 text-center">
        <h2 className="text-2xl font-bold mb-4 text-danger-text">{t('finance.FinanceError.text_1647b9db6c')}</h2>
        <p className="text-secondary mb-6">{t('finance.FinanceError.text_1879a51e18')}</p>
        <Link data-testid="admin_finance-error-state" href={ADMIN_FINANCE_SUMMARY_ROUTES.dashboard} className="inline-flex min-h-11 min-w-11 items-center justify-center px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">
          {t('finance.FinanceError.text_cdac261089')}</Link>
      </div>
    );
  }

  return (
    <div className="min-h-full flex items-center justify-center finance-module">
      <div className="text-center">
        <p className="font-medium text-danger-text">{t('finance.FinanceError.text_2dc9d37464')}</p>        <p className="text-sm mt-1 text-secondary">{t('finance.FinanceError.text_22b2c820bf')}</p>
        <button type="button"
          onClick={() => reset()}
          className="mt-4 px-4 py-2 rounded-md font-medium text-on-primary bg-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out min-h-11 min-w-11 motion-safe:active:scale-95"
         data-testid="admin_finance-error-state-2">
          {t('finance.FinanceError.text_042c862e44')}</button>
      </div>
    </div>
  );
}
