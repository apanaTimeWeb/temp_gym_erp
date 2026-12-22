// DATA FLOW: Transient UI modal open/edit state → Zustand store → expense modal & toolbar.
'use client';
import { create } from 'zustand';

import type { Expense } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/types/manager_expense_register_and_reporting.types';

interface ManagerExpenseRegisterAndReportingUiState {
  showModal: boolean;
  editId: string | null;
  editData: Partial<Expense> | null;
  openAdd: () => void;
  openEdit: (expense: Expense) => void;
  closeModal: () => void;
}

/** Transient UI store for the Expense create/edit modal (never caches server lists). */
export const useManagerExpenseRegisterAndReportingUiStore = create<ManagerExpenseRegisterAndReportingUiState>((set) => ({
  showModal: false,
  editId: null,
  editData: null,
  openAdd: () => set({ showModal: true, editId: null, editData: null }),
  openEdit: (expense) => set({ showModal: true, editId: expense.id, editData: { ...expense, date: expense.date.split('T')[0] || '' } }),
  closeModal: () => set({ showModal: false, editId: null, editData: null }),
}));
