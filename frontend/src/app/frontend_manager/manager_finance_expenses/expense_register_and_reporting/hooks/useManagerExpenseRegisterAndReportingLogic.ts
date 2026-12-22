// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import { ManagerExpenseRegisterAndReportingApi } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.api';
import { MANAGER_EXPENSE_STATUS_PAID } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting.constants';
import { EXPENSE_ALL_STATUS_FILTER } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting_shared.constants';
import { useDeleteExpenseMutation, useSaveExpenseMutation } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingMutations';
import { useManagerExpenseRegisterAndReportingUiStore } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/state/useManagerExpenseRegisterAndReportingUiStore';
import type { Expense, ManagerExpenseRegisterAndReportingViewModel } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/types/manager_expense_register_and_reporting.types';
import {
  showManagerExpenseRegisterAndReportingErrorToast,
  showManagerExpenseRegisterAndReportingSuccessToast,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.error_toast';
import {
  createExpenseIdempotencyKey,
  getExpenseIntentIdempotencyKey,
  type ExpenseIntentKeyRecord,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.idempotency';
import { ManagerExpenseRegisterAndReportingBuildCsv } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/ManagerExpenseRegisterAndReportingFormatters';

const DEFAULT_EXPENSE_RANGE = 'this_month';
const SAFE_EXPORT_FALLBACK = 'Unable to complete the request. Please try again.';

/** @description Coordinates expense list URL filters, pagination, lazy CSV export, idempotent save/delete/mark-paid flows, and modal state. */
export function useManagerExpenseRegisterAndReportingLogic(): ManagerExpenseRegisterAndReportingViewModel {
  const saveIntentKeyRef = useRef<ExpenseIntentKeyRecord | null>(null);
  const mutationIntentKeysRef = useRef(new Map<string, string>());
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ui = useManagerExpenseRegisterAndReportingUiStore();

  const search = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || EXPENSE_ALL_STATUS_FILTER;
  const range = searchParams.get('range') || DEFAULT_EXPENSE_RANGE;
  const startDate = range === 'custom' ? (searchParams.get('startDate') || '') : '';
  const endDate = range === 'custom' ? (searchParams.get('endDate') || '') : '';
  const rawPage = Number(searchParams.get('page') || '1');
  const currentPage = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const setUrlParam = useCallback((key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || (key === 'status' && value === EXPENSE_ALL_STATUS_FILTER) || (key === 'page' && value === '1')) params.delete(key);
    else params.set(key, value);
    if (key === 'range' && value !== 'custom') {
      params.delete('startDate');
      params.delete('endDate');
    }
    if (key !== 'page') params.delete('page');
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const setCustomDateRange = useCallback((nextStart: string, nextEnd: string) => {
    if (!nextStart || !nextEnd || nextStart > nextEnd) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('range', 'custom');
    params.set('startDate', nextStart);
    params.set('endDate', nextEnd);
    params.delete('page');
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  // EFFECT: Strip malformed negative or non-integer page URL parameter.
  useEffect(() => {
    if (searchParams.has('page') && (!Number.isSafeInteger(rawPage) || rawPage < 1)) setUrlParam('page', null);
  }, [rawPage, searchParams, setUrlParam]);

  const saveMutation = useSaveExpenseMutation();
  const deleteMutation = useDeleteExpenseMutation();

  const saveExpense = useCallback(async (data: Partial<Expense>, callerIdempotencyKey?: string) => {
    const payload = { ...data, id: ui.editId || undefined };
    const idempotencyKey = callerIdempotencyKey ?? getExpenseIntentIdempotencyKey(saveIntentKeyRef, payload);
    try {
      const response = await saveMutation.mutateAsync({ ...payload, idempotencyKey });
      saveIntentKeyRef.current = null;
      showManagerExpenseRegisterAndReportingSuccessToast(response.message, `manager-expense-${ui.editId ?? 'new'}-save`);
      ui.closeModal();
    } catch (error: unknown) {
      showManagerExpenseRegisterAndReportingErrorToast(error, `manager-expense-${ui.editId ?? 'new'}-save-error`, SAFE_EXPORT_FALLBACK);
      throw error;
    }
  }, [saveMutation, ui]);

  const deleteExpense = useCallback(async (id: string) => {
    const idempotencyKey = mutationIntentKeysRef.current.get(`delete:${id}`) ?? createExpenseIdempotencyKey();
    mutationIntentKeysRef.current.set(`delete:${id}`, idempotencyKey);
    try {
      const response = await deleteMutation.mutateAsync({ id, idempotencyKey });
      mutationIntentKeysRef.current.delete(`delete:${id}`);
      showManagerExpenseRegisterAndReportingSuccessToast(response.message, `manager-expense-${id}-delete`);
    } catch (error: unknown) {
      showManagerExpenseRegisterAndReportingErrorToast(error, `manager-expense-${id}-delete-error`, SAFE_EXPORT_FALLBACK);
      throw error;
    }
  }, [deleteMutation]);

  const markAsPaid = useCallback(async (id: string) => {
    const idempotencyKey = mutationIntentKeysRef.current.get(`paid:${id}`) ?? createExpenseIdempotencyKey();
    mutationIntentKeysRef.current.set(`paid:${id}`, idempotencyKey);
    try {
      const response = await saveMutation.mutateAsync({ id, status: MANAGER_EXPENSE_STATUS_PAID, idempotencyKey });
      mutationIntentKeysRef.current.delete(`paid:${id}`);
      showManagerExpenseRegisterAndReportingSuccessToast(response.message, `manager-expense-${id}-paid`);
    } catch (error: unknown) {
      showManagerExpenseRegisterAndReportingErrorToast(error, `manager-expense-${id}-paid-error`, SAFE_EXPORT_FALLBACK);
    }
  }, [saveMutation]);

  const exportExpenses = useCallback(() => {
    const params = {
      search, status: statusFilter !== EXPENSE_ALL_STATUS_FILTER ? statusFilter : '', page: '1', limit: '1000', range,
      ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}),
    };
    void ManagerExpenseRegisterAndReportingApi.fetchExpenses(params).then((response) => {
      if (!response.success || !response.data) {
        showManagerExpenseRegisterAndReportingErrorToast(null, 'manager-expense-export-error', response.message || SAFE_EXPORT_FALLBACK);
        return;
      }
      const blob = new Blob([ManagerExpenseRegisterAndReportingBuildCsv(response.data.expenses)], { type: 'text/csv;charset=utf-8;' });
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.download = 'manager-expenses.csv';
      anchor.click();
      URL.revokeObjectURL(href);
    }).catch((error: unknown) => {
      showManagerExpenseRegisterAndReportingErrorToast(error, 'manager-expense-export-error', SAFE_EXPORT_FALLBACK);
    });
  }, [endDate, range, search, startDate, statusFilter]);

  return useMemo(() => ({
    range, setRange: (value: string) => setUrlParam('range', value),
    startDate, endDate, setCustomDateRange,
    search, setSearch: (value) => setUrlParam('search', value || null),
    statusFilter, setStatusFilter: (value) => setUrlParam('status', value),
    currentPage, setCurrentPage: (value) => setUrlParam('page', String(value)),
    showModal: ui.showModal, setShowModal: (show) => { if (show) ui.openAdd(); else ui.closeModal(); },
    editId: ui.editId, editData: ui.editData, openAdd: ui.openAdd, openEdit: ui.openEdit,
    saveExpense, deleteExpense, markAsPaid, exportExpenses,
    saving: saveMutation.isPending || deleteMutation.isPending,
  }), [currentPage, deleteExpense, deleteMutation.isPending, endDate, exportExpenses, markAsPaid, range, saveExpense, saveMutation.isPending, search, setCustomDateRange, setUrlParam, startDate, statusFilter, ui]);
}
