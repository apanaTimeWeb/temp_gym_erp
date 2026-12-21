"use client";
// RESPONSIBILITY: RHF v7 + Zod dialog wrapper for recording or adjusting staff & manager attendance punches.
// DATA FLOW: modal props & API reference options → RHF validation → onSubmit DTO → mutation & confirmation hooks.

import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { Loader2, UserCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, useWatch, type FieldErrors, type SubmitHandler } from 'react-hook-form';
import AdminAttendanceStaffFormFields from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/modal/AdminAttendanceStaffFormFields';
import { useAdminAttendanceDashboardModalFocus } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardModalFocus';
import {
  staffAttendanceFormSchema,
  type StaffAttendanceFormValues,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/schemas/AdminAttendanceDashboardSchemas';
import type {
  AdminAttendanceStaffManagerModalProps,
  CreateStaffAttendanceDto,
  StaffAttendanceRecord,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';

const FORM_FIELD_DOM_ORDER: ReadonlyArray<keyof StaffAttendanceFormValues> = [
  'name',
  'role',
  'branchName',
  'date',
  'shift',
  'status',
  'checkInTime',
  'checkOutTime',
  'adminNotes',
];

function getInitialFormValues(editingRecord: StaffAttendanceRecord | null): StaffAttendanceFormValues {
  const todayLocal = format(new Date(), 'yyyy-MM-dd');
  if (editingRecord) {
    return {
      staffId: editingRecord.staffId,
      name: editingRecord.name,
      role: editingRecord.role,
      branchName: editingRecord.branchName,
      shift: editingRecord.shift,
      date: editingRecord.date,
      status: editingRecord.status,
      checkInTime: editingRecord.checkInTime === '—' ? '' : editingRecord.checkInTime,
      checkOutTime: editingRecord.checkOutTime ?? '',
      adminNotes: editingRecord.adminNotes ?? '',
    };
  }
  return {
    staffId: undefined,
    name: '',
    role: 'Manager',
    branchName: '',
    shift: 'Morning (06:00 - 15:00)',
    date: todayLocal,
    status: 'present',
    checkInTime: '',
    checkOutTime: '',
    adminNotes: '',
  };
}

function StaffAttendanceFormDialog({
  editingRecord,
  staffOptions,
  staffOptionsPending,
  staffOptionsError,
  onRetryStaffOptions,
  branches,
  branchError,
  onRetryBranches,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}: Omit<AdminAttendanceStaffManagerModalProps, 'isOpen'>) {
  const t = useTranslations();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [showDiscardPrompt, setShowDiscardPrompt] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<StaffAttendanceFormValues>({
    resolver: zodResolver(staffAttendanceFormSchema),
    defaultValues: getInitialFormValues(editingRecord),
  });

  const activeStatus = useWatch({ control, name: 'status' });
  const selectedStaffId = useWatch({ control, name: 'staffId' }) ?? '';

  const requestClose = useCallback(() => {
    if (isSubmitting) return;
    if (isDirty && !showDiscardPrompt) {
      setShowDiscardPrompt(true);
      return;
    }
    setShowDiscardPrompt(false);
    onClose();
  }, [isDirty, isSubmitting, onClose, showDiscardPrompt]);

  useAdminAttendanceDashboardModalFocus({
    isOpen: true,
    isSubmitting,
    dialogRef,
    onRequestClose: requestClose,
  });

  // EFFECT: Guard browser unload when unsaved manual attendance edits exist.
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const handleStaffPresetChange = (staffIdValue: string) => {
    const found = staffOptions.find((option) => option.id === staffIdValue);
    setValue('staffId', staffIdValue || undefined, { shouldDirty: true, shouldValidate: true });
    if (found) {
      setValue('name', found.name, { shouldDirty: true, shouldValidate: true });
      setValue('role', found.role, { shouldDirty: true, shouldValidate: true });
      setValue('branchName', found.branchName, { shouldDirty: true, shouldValidate: true });
      setValue('shift', found.shift, { shouldDirty: true, shouldValidate: true });
    }
  };

  const onValidSubmit: SubmitHandler<StaffAttendanceFormValues> = async (values) => {
    const dto: CreateStaffAttendanceDto = {
      staffId: values.staffId,
      name: values.name.trim(),
      role: values.role,
      branchName: values.branchName.trim(),
      shift: values.shift,
      date: values.date,
      status: values.status,
      checkInTime: values.status === 'on-leave' ? '—' : values.checkInTime.trim(),
      checkOutTime: values.status === 'on-leave' ? null : (values.checkOutTime?.trim() || null),
      adminNotes: values.adminNotes?.trim() || undefined,
    };
    await onSubmit(dto, editingRecord?.id);
  };

  const onInvalidSubmit = (fieldErrors: FieldErrors<StaffAttendanceFormValues>) => {
    const firstKey = FORM_FIELD_DOM_ORDER.find((key) => Boolean(fieldErrors[key]));
    if (!firstKey) return;
    setFocus(firstKey);
    document.getElementById(`staff-attendance-field-${String(firstKey)}`)?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  };

  const branchChoices = Array.from(new Set([...branches, editingRecord?.branchName ?? ''].filter(Boolean)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-attendance-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop"
      data-testid="admin_attendance_dashboard-staff-modal"
    >
      <div ref={dialogRef} className="bg-overlay w-full max-w-lg rounded-2xl border border-border shadow-dialog overflow-hidden flex flex-col max-h-dialog-mobile md:max-h-dialog-desktop">
        <div className="flex items-center justify-between p-5 border-b border-border bg-surface-highlight">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center shrink-0">
              <UserCheck size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="manual-attendance-modal-title" className="text-section-title font-bold text-text-primary truncate">
                {editingRecord ? t('attendance.staff.modal.editTitle') : t('attendance.staff.modal.createTitle')}
              </h2>
              <p className="text-xs text-secondary mt-0.5">{t('attendance.staff.modal.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={isSubmitting}
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-secondary hover:text-primary rounded-lg hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            aria-label={t('attendance.staff.modal.closeAria')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)} className="p-5 space-y-4 overflow-y-auto" noValidate>
          {showDiscardPrompt ? (
            <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-warning-bg border border-warning rounded-xl text-warning-text text-xs font-semibold">
              <span>{t('attendance.shared.unsaved.discardConfirm')}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowDiscardPrompt(false)}
                  className="min-h-11 px-3 rounded-lg border border-border-input bg-card text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  {t('attendance.staff.modal.cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDiscardPrompt(false);
                    onClose();
                  }}
                  className="min-h-11 px-3 rounded-lg bg-danger text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  {t('attendance.staff.modal.closeAria')}
                </button>
              </div>
            </div>
          ) : null}

          {serverError ? (
            <div role="alert" className="p-3 bg-danger-bg border border-danger rounded-xl text-danger-text text-xs font-semibold">
              {serverError}
            </div>
          ) : null}

          <AdminAttendanceStaffFormFields
            isEditing={Boolean(editingRecord)}
            selectedStaffId={selectedStaffId}
            activeStatus={activeStatus}
            staffOptions={staffOptions}
            staffOptionsPending={staffOptionsPending}
            staffOptionsError={staffOptionsError}
            onRetryStaffOptions={onRetryStaffOptions}
            branchChoices={branchChoices}
            branchError={branchError}
            onRetryBranches={onRetryBranches}
            errors={errors}
            register={register}
            setValue={setValue}
            onSelectStaffPreset={handleStaffPresetChange}
          />

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              onClick={requestClose}
              disabled={isSubmitting}
              className="min-h-11 px-4 py-2.5 rounded-xl border border-border-input bg-card hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              {t('attendance.staff.modal.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              data-testid="admin_attendance_dashboard-staff-modal-submit"
              className="min-h-11 min-w-44 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : null}
              <span>{editingRecord ? t('attendance.staff.modal.submitUpdate') : t('attendance.staff.modal.submitCreate')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** @description Keyed dialog wrapper that initializes RHF cleanly without cascading effect state resets. */
export default function AdminAttendanceStaffManagerModal({
  isOpen,
  editingRecord,
  staffOptions,
  staffOptionsPending,
  staffOptionsError,
  onRetryStaffOptions,
  branches,
  branchError,
  onRetryBranches,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}: AdminAttendanceStaffManagerModalProps) {
  if (!isOpen) return null;
  return (
    <StaffAttendanceFormDialog
      key={editingRecord?.id ?? 'create'}
      editingRecord={editingRecord}
      staffOptions={staffOptions}
      staffOptionsPending={staffOptionsPending}
      staffOptionsError={staffOptionsError}
      onRetryStaffOptions={onRetryStaffOptions}
      branches={branches}
      branchError={branchError}
      onRetryBranches={onRetryBranches}
      isSubmitting={isSubmitting}
      serverError={serverError}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}
