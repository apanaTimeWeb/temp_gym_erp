// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCallback, useMemo } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';

import { ManagerFinancePaymentsAndSummaryApi } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.api';
import { ManagerFinancePaymentsAndSummaryQueryKeys } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.query_keys';
import { FINANCE_ALL_FILTER } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/constants/manager_finance_payments_and_summary_shared.constants';
import { MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_LEGACY_TAB_QUERY_PARAM, MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_VIEW_QUERY_PARAM } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/constants/manager_finance_payments_and_summary_view.constants';
import { useManagerFinancePaymentsAndSummaryPayments, useManagerFinancePaymentsAndSummarySummary } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryQueries';
import { useManagerFinancePaymentsAndSummaryUiStore } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/state/useManagerFinancePaymentsAndSummaryUiStore';
import type { Payment } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary.types';
import type { ManagerFinancePaymentsAndSummaryViewId } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary_view.types';
import type { ManagerFinancePaymentsAndSummaryViewModel } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary_view_model.types';
import { ManagerFinancePaymentsAndSummaryBuildViewSearchParams } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryBuildViewSearchParams';
import { getManagerFinancePaymentsAndSummaryErrorMessage, ManagerFinancePaymentsAndSummaryDomainError } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryDomainError';
import { showManagerFinancePaymentsAndSummaryErrorToast } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryErrorToast';
import { ManagerFinancePaymentsAndSummaryDisplayValue, ManagerFinancePaymentsAndSummaryFormatCurrency, ManagerFinancePaymentsAndSummaryFormatDate } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryFormatters';
import { resolveManagerFinancePaymentsAndSummaryView } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryResolveView';

function isSafeExportUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (/^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed, window.location.origin);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char
  ));
}

function sanitizeCsvCell(cell: unknown): string {
  const value = String(cell ?? '');
  const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * @description Coordinates URL-backed finance filters, scoped payments/summary queries, reload, export, and receipt-print commands.
 * @dependencies Module API/query hooks, query-key registry, URL view helpers, formatters, permissions scope, translations, and UI store.
 * @edge-case Filter changes reset pagination; PDF exports allow only safe http(s) or base64 PDF URLs; CSV cells neutralize formula injection.
 */
export function useManagerFinancePaymentsAndSummaryLogic(): ManagerFinancePaymentsAndSummaryViewModel {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const locale = useLocale();
  const { user } = usePermissions();
  const scope = useMemo(() => ({ tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null }), [user?.id, user?.tenantId]);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const ui = useManagerFinancePaymentsAndSummaryUiStore();

  const tab = resolveManagerFinancePaymentsAndSummaryView(
    searchParams.get(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_VIEW_QUERY_PARAM),
    searchParams.get(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_LEGACY_TAB_QUERY_PARAM),
  );
  const setTab = useCallback((nextTab: ManagerFinancePaymentsAndSummaryViewId) => {
    const query = ManagerFinancePaymentsAndSummaryBuildViewSearchParams(searchParams.toString(), nextTab);
    router.push(`${pathname}?${query}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const range = searchParams.get('range') || 'this_month';
  const search = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || FINANCE_ALL_FILTER;
  const methodFilter = searchParams.get('method') || FINANCE_ALL_FILTER;
  const rawPage = Number(searchParams.get('page') || '1');
  const currentPage = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';

  const setUrlParam = useCallback((key: string, value: string | null) => {
    const current = new URLSearchParams(searchParams.toString());
    if (value && value !== FINANCE_ALL_FILTER) current.set(key, value);
    else current.delete(key);
    if (key !== 'page') current.set('page', '1');
    router.push(`${pathname}?${current.toString()}`);
  }, [pathname, router, searchParams]);

  const setSearch = useCallback((value: string) => setUrlParam('search', value || null), [setUrlParam]);
  const setStatusFilter = useCallback((value: string) => setUrlParam('status', value), [setUrlParam]);
  const setMethodFilter = useCallback((value: string) => setUrlParam('method', value), [setUrlParam]);
  const setCurrentPage = useCallback((value: number) => setUrlParam('page', String(value)), [setUrlParam]);
  const setStartDate = useCallback((value: string) => setUrlParam('startDate', value || null), [setUrlParam]);
  const setEndDate = useCallback((value: string) => setUrlParam('endDate', value || null), [setUrlParam]);

  const queryParams = useMemo(() => ({ search, status: statusFilter, method: methodFilter, page: String(currentPage), limit: '10', range, startDate, endDate }), [currentPage, endDate, methodFilter, range, search, startDate, statusFilter]);
  const paymentsQuery = useManagerFinancePaymentsAndSummaryPayments(queryParams);
  const summaryQuery = useManagerFinancePaymentsAndSummarySummary(range, startDate, endDate);
  const financeQueryError = [paymentsQuery.error, summaryQuery.error].find(Boolean);
  const errorMessage = financeQueryError ? getManagerFinancePaymentsAndSummaryErrorMessage(financeQueryError, t('TEXT_GENERIC_ERROR')) : '';
  const summaryErrorMessage = summaryQuery.error ? getManagerFinancePaymentsAndSummaryErrorMessage(summaryQuery.error, t('TEXT_GENERIC_ERROR')) : '';

  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ManagerFinancePaymentsAndSummaryQueryKeys.scopedAll(scope) });
  }, [queryClient, scope]);

  const reportError = useCallback((error: unknown, toastId: string) => {
    const safeMsg = getManagerFinancePaymentsAndSummaryErrorMessage(error, t('TEXT_GENERIC_ERROR'));
    ui.showToast(safeMsg, 'error');
    showManagerFinancePaymentsAndSummaryErrorToast(error, toastId, t('TEXT_GENERIC_ERROR'));
  }, [t, ui]);

  const exportCSV = useCallback(async () => {
    try {
      const allPayments: Payment[] = [];
      for (let page = 1; page <= 1000; page += 1) {
        const response = await ManagerFinancePaymentsAndSummaryApi.fetchPayments({ ...queryParams, page: String(page), limit: '1000' });
        if (!response.success) throw new ManagerFinancePaymentsAndSummaryDomainError(response.message || t('TEXT_GENERIC_ERROR'), response.validationErrors, response.statusCode);
        const batch = response.data?.payments ?? [];
        allPayments.push(...batch);
        if (allPayments.length >= (response.data?.total ?? 0) || batch.length === 0) break;
      }
      const header = [t('TABLE_HEADER_INVOICE_NO'), t('TABLE_HEADER_MEMBER'), t('TABLE_HEADER_PLAN'), t('TABLE_HEADER_AMOUNT'), t('TABLE_HEADER_METHOD'), t('TABLE_HEADER_STATUS'), t('TABLE_HEADER_DATE')];
      const rows = [header, ...allPayments.map((p) => [p.invoiceNumber, ManagerFinancePaymentsAndSummaryDisplayValue(p.member?.name), ManagerFinancePaymentsAndSummaryDisplayValue(p.member?.plan?.name), ManagerInfrastructureFromManagerMinorUnits(p.amount), p.method, p.status, ManagerFinancePaymentsAndSummaryFormatDate(p.paidAt, locale)])];
      const blob = new Blob([rows.map((r) => r.map(sanitizeCsvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `finance_${new Date().toISOString().split('T')[0]}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) { reportError(error, 'manager-finance-export-csv-error'); }
  }, [locale, queryParams, reportError, t]);

  const exportPDF = useCallback(async () => {
    try {
      const response = await ManagerFinancePaymentsAndSummaryApi.exportPaymentsReport('pdf');
      if (!response.success) throw new ManagerFinancePaymentsAndSummaryDomainError(response.message || t('TEXT_GENERIC_ERROR'), response.validationErrors, response.statusCode);
      const exportUrl = response.data?.url;
      if (exportUrl && isSafeExportUrl(exportUrl)) window.open(exportUrl, '_blank', 'noopener,noreferrer');
      else if (exportUrl) reportError(new ManagerFinancePaymentsAndSummaryDomainError(t('TEXT_GENERIC_ERROR')), 'manager-finance-export-pdf-error');
    } catch (error) { reportError(error, 'manager-finance-export-pdf-error'); }
  }, [reportError, t]);

  const printReceipt = useCallback((id: string) => {
    const payment = paymentsQuery.data?.payments.find((item) => item.id === id);
    if (!payment) { reportError(new ManagerFinancePaymentsAndSummaryDomainError(t('TEXT_GENERIC_ERROR')), 'manager-finance-print-error'); return; }
    const popup = window.open('', '_blank');
    if (!popup) { reportError(new ManagerFinancePaymentsAndSummaryDomainError(t('TEXT_GENERIC_ERROR')), 'manager-finance-print-error'); return; }
    popup.opener = null;
    const formattedAmount = ManagerFinancePaymentsAndSummaryFormatCurrency(payment.amount, ManagerEnvConfig.currencyCode, locale);
    popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(payment.invoiceNumber)}</title><style>body{font:14px system-ui;padding:32px;color:CanvasText}h1{font-size:20px}dl{display:grid;grid-template-columns:140px 1fr;gap:10px}dt{font-weight:600}</style></head><body><h1>${escapeHtml(t('COPY_PRINT_RECEIPT'))}</h1><dl><dt>${escapeHtml(t('TABLE_HEADER_INVOICE_NO'))}</dt><dd>${escapeHtml(payment.invoiceNumber)}</dd><dt>${escapeHtml(t('TABLE_HEADER_MEMBER'))}</dt><dd>${escapeHtml(ManagerFinancePaymentsAndSummaryDisplayValue(payment.member?.name))}</dd><dt>${escapeHtml(t('TABLE_HEADER_AMOUNT'))}</dt><dd>${escapeHtml(formattedAmount)}</dd><dt>${escapeHtml(t('TABLE_HEADER_METHOD'))}</dt><dd>${escapeHtml(payment.method)}</dd><dt>${escapeHtml(t('TABLE_HEADER_STATUS'))}</dt><dd>${escapeHtml(payment.status)}</dd><dt>${escapeHtml(t('TABLE_HEADER_DATE'))}</dt><dd>${escapeHtml(ManagerFinancePaymentsAndSummaryFormatDate(payment.paidAt, locale))}</dd></dl></body></html>`);
    popup.document.close(); popup.focus(); popup.print();
  }, [locale, paymentsQuery.data?.payments, reportError, t]);

  return { tab, setTab, range, search, setSearch, statusFilter, setStatusFilter, methodFilter, setMethodFilter, currentPage, setCurrentPage, startDate, setStartDate, endDate, setEndDate, payments: paymentsQuery.data?.payments ?? [], summary: summaryQuery.data ?? null, totalPayments: paymentsQuery.data?.total ?? 0, isPending: paymentsQuery.isPending, isError: paymentsQuery.isError, errorMessage, summaryPending: summaryQuery.isPending, summaryError: summaryErrorMessage, reload, exportCSV, exportPDF, printReceipt, toast: ui.toast, showToast: ui.showToast, hideToast: ui.hideToast };
}
