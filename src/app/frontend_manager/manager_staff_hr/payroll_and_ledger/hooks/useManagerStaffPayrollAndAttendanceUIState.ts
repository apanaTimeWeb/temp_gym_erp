// DATA FLOW: Owning module inputs → this hook state/derived result → consuming module-owned components.
'use client';
import { createContext, createElement, useState, useCallback, useContext, useMemo, type ReactNode } from 'react';

import type { ManagerToastType } from '@/components/ui/manager_toast/ManagerToastTypes';

import { EMPTY_STAFF } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/constants/manager_staff_payroll_and_attendance_form_defaults.constants';
import type { Staff } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/types/manager_staff_hr_payroll_and_ledger.types';


/** Orchestrates the owning Manager feature behavior while preserving its documented state boundary. */
/**
 * @description Coordinates hr feature state and its documented UI/API boundary through useManagerStaffPayrollAndAttendanceUIState.
 * @dependencies Uses ManagerStaffPayrollAndAttendanceFormTypes, ManagerStaffPayrollAndAttendanceTypes, ManagerToastTypes.
 * @edge-case preserves documented empty, retry, and boundary states for this module.
 */
/** @description Module-owned custom hook for the owning Manager feature. @dependencies Uses documented module state/API infrastructure only. @edge-case Preserves loading, empty, error, retry, and permission-sensitive behavior defined by the feature contract. */
// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
/**
 * @description useManagerStaffPayrollAndAttendanceUIState owns the hr feature-level flow described by the module contract.
 * @dependencies Uses feature-owned APIs, query keys, schemas, types, constants, stores, and approved global infrastructure only.
 * @edge-case Preserves loading, empty, error, retry, cancellation, permission, and direct-URL behavior documented for this flow.
 */
export type ManagerPayrollAndLedgerUIContextValue = {
  showModal: boolean;
  setShowModal: (value: boolean) => void;
  showPayrollModal: boolean;
  setShowPayrollModal: (value: boolean) => void;
  paymentModal: { payrollId: string; staffName: string; pendingAmount: number } | null;
  setPaymentModal: (value: { payrollId: string; staffName: string; pendingAmount: number } | null) => void;
  editId: string | null;
  setEditId: (value: string | null) => void;
  editData: Partial<Staff> | null;
  setEditData: (value: Partial<Staff> | null) => void;
  viewProfileData: Staff | null;
  setViewProfileData: (value: Staff | null) => void;
  toast: { message: string; type: ManagerToastType } | null;
  showToast: (msg: string, t: ManagerToastType) => void;
  hideToast: () => void;
  openAdd: () => void;
  openEdit: (s: Staff) => void;
  openAddPayroll: () => void;
  saving: boolean;
  setSaving: (value: boolean) => void;
};

const ManagerPayrollAndLedgerUIContext = createContext<ManagerPayrollAndLedgerUIContextValue | null>(null);

function useLocalPayrollAndLedgerUIState(): ManagerPayrollAndLedgerUIContextValue {
  const [showModal, setShowModal] = useState(false);
  const [showPayrollModal, setShowPayrollModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState<{ payrollId: string; staffName: string; pendingAmount: number; } | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<Staff> | null>(null);
  const [viewProfileData, setViewProfileData] = useState<Staff | null>(null);
  const [toast, setToast] = useState<{ message: string; type: ManagerToastType } | null>(null);

  const showToast = useCallback((msg: string, t: ManagerToastType) => setToast({ message: msg, type: t }), []);
  const hideToast = useCallback(() => setToast(null), []);

  const [saving, setSaving] = useState(false);

  const openAdd = useCallback(() => {
    setEditId(null);
    setEditData(EMPTY_STAFF);
    setShowModal(true);
  }, []);

  const openEdit = useCallback((s: Staff) => {
    setEditId(s.id);
    setEditData({ 
      name: s.name, 
      email: s.email, 
      phone: s.phone, 
      role: s.role, 
      salary: s.salary, 
      branch: s.branch, 
      gender: s.gender, 
      address: s.address || '', 
      aadhaar: s.aadhaar || '',
      upiId: s.upiId || '',
      advanceSalary: s.advanceSalary || 0,
      isActive: s.isActive,
      joinDate: new Date(s.joinDate).toISOString().split('T')[0] 
    });
    setShowModal(true);
  }, []);

  const openAddPayroll = useCallback(() => {
    setShowPayrollModal(true);
  }, []);

  return useMemo(() => ({
    showModal, setShowModal,
    showPayrollModal, setShowPayrollModal,
    paymentModal, setPaymentModal,
    editId, setEditId,
    editData, setEditData,
    viewProfileData, setViewProfileData,
    toast, showToast, hideToast,
    openAdd, openEdit, openAddPayroll,
    saving, setSaving
  }), [
    showModal, showPayrollModal, paymentModal, editId, editData, viewProfileData,
    toast, showToast, hideToast, openAdd, openEdit, openAddPayroll, saving
  ]);
}

export function ManagerPayrollAndLedgerUIProvider({ children }: { children: ReactNode }) {
  const value = useLocalPayrollAndLedgerUIState();
  return createElement(ManagerPayrollAndLedgerUIContext.Provider, { value }, children);
}

export function useManagerStaffPayrollAndAttendanceUIState(): ManagerPayrollAndLedgerUIContextValue {
  const local = useLocalPayrollAndLedgerUIState();
  const shared = useContext(ManagerPayrollAndLedgerUIContext);
  return shared ?? local;
}
