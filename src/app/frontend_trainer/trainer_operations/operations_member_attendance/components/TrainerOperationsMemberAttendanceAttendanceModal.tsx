"use client";
// RESPONSIBILITY: Modal for recording a member attendance entry.
// DATA FLOW: props (from TrainerAttendanceMain) → react-hook-form + zod → onSubmit mutation
import { useId, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, CheckCircle, Loader2, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm, Controller } from 'react-hook-form';
import type { FieldErrors } from 'react-hook-form';

import { TRAINER_ATTENDANCE_RECORD_TYPE } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceConstants';
import { TrainerAttendanceFormSchema } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/schemas/TrainerOperationsMemberAttendanceAttendanceFormSchema';
import { TrainerAttendanceEmptyForm } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceEmptyForm';
import { useTrainerInfrastructureUnsavedChangesGuard } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/TrainerOperationsMemberAttendanceuseTrainerInfrastructureUnsavedChangesGuard';
import TrainerInfrastructureSearchableDropdown from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceTrainerInfrastructureSearchableDropdown';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/TrainerOperationsMemberAttendanceuseTrainerInfrastructureDialogFocusTrap';
import { TrainerAttendanceMaskSensitiveData } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceDisplayFormatters';
import { TrainerOperationsMemberAttendanceTraineeChecklist } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceTraineeChecklist';
import type { TrainerAttendanceModalProps } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceModalProps';
import type { TrainerAttendanceFormValues } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceTypes';

/**
 * @description Modal for recording a new attendance entry (member or staff).
 * @dependencies props (from TrainerAttendanceMain) → react-hook-form + zod → onSubmit mutation
 * @edge-case Preserves entered values after validation/API failure and blocks duplicate submission while pending.
 */
export default function TrainerAttendanceModal(props: TrainerAttendanceModalProps) {
  if (!props.isOpen) return null;
  return <TrainerAttendanceModalContent key={props.initialMemberId || 'default'} {...props} />;
}

function TrainerAttendanceModalContent({ isOpen, onClose, members, membersLoading, membersError, onRetryMembers, saving, onSubmit, testId = 'trainer-attendance-attendance-modal-root', initialMemberId = '' }: TrainerAttendanceModalProps) {
  const t = useTranslations('TRAINER_ATTENDANCE');
  const dialogRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'single' | 'multi'>('single');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(initialMemberId ? [initialMemberId] : []);
  const [memberFilterText, setMemberFilterText] = useState('');

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<TrainerAttendanceFormValues>({
    resolver: zodResolver(TrainerAttendanceFormSchema),
    defaultValues: TrainerAttendanceEmptyForm(initialMemberId),
    mode: 'onTouched',
  });

  const guardNavigation = useTrainerInfrastructureUnsavedChangesGuard(isDirty && !saving);
  const titleId = useId();
  useTrainerInfrastructureDialogFocusTrap({ isOpen, dialogRef, onEscape: () => void guardNavigation(onClose) });

  const handleClose = () => { void guardNavigation(onClose); };

  const toggleMemberCheckbox = (id: string) => {
    setSelectedMemberIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      setValue('memberId', next[0] || '', { shouldValidate: true });
      return next;
    });
  };

  const handleSelectAllFiltered = (filteredIds: string[]) => {
    const allSelected = filteredIds.every((id) => selectedMemberIds.includes(id));
    const next = allSelected
      ? selectedMemberIds.filter((id) => !filteredIds.includes(id))
      : Array.from(new Set([...selectedMemberIds, ...filteredIds]));
    setSelectedMemberIds(next);
    setValue('memberId', next[0] || '', { shouldValidate: true });
  };

  const filteredMembers = members.filter((m) => {
    if (!memberFilterText.trim()) return true;
    const q = memberFilterText.toLowerCase();
    return m.name.toLowerCase().includes(q) || (m.phone && m.phone.includes(q));
  });

  const handleFormSubmit = async (data: TrainerAttendanceFormValues) => {
    const ids = mode === 'multi' && selectedMemberIds.length > 0 ? selectedMemberIds : [data.memberId];
    for (const mId of ids) {
      await onSubmit({
        type: data.type,
        memberId: mId,
        date: data.date,
        checkIn: data.checkIn,
        checkOut: data.checkOut,
        notes: data.notes,
        sessionType: data.sessionType,
      });
    }
  };

  const handleInvalid = (fieldErrors: FieldErrors<TrainerAttendanceFormValues>) => {
    const fieldOrder: (keyof TrainerAttendanceFormValues)[] = ['memberId', 'date', 'checkIn', 'checkOut', 'sessionType', 'notes'];
    const fieldIdMap: Partial<Record<keyof TrainerAttendanceFormValues, string>> = {
      memberId: 'attendance-member-selector',
      date: 'attendance-date',
      checkIn: 'attendance-check-in',
      checkOut: 'attendance-check-out',
      sessionType: 'attendance-session-type',
      notes: 'attendance-notes',
    };
    const firstInvalid = fieldOrder.find((field) => Boolean(fieldErrors[field]));
    if (!firstInvalid) return;
    setFocus(firstInvalid);
    const id = fieldIdMap[firstInvalid];
    const target = id ? document.getElementById(id) : null;
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto" ref={dialogRef} role="dialog" aria-modal={true} aria-labelledby={titleId} data-testid={testId}>
      <div className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-md max-h-dialog-desktop flex flex-col overflow-visible border border-border motion-safe:transition-opacity motion-safe:duration-base">
        <div className="flex justify-between items-center p-5 border-b border-border shrink-0 bg-overlay rounded-t-2xl">
          <div>
            <h3 id={titleId} className="font-bold text-lg text-text-primary">{t("TEXT_RECORD_ATTENDANCE")}</h3>
            <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_MA_MODAL_SUBTITLE')}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="min-w-11 min-h-11 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page text-text-secondary hover:text-primary-text hover:bg-primary-subtle p-1 rounded-md motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer"
            aria-label={t("TEXT_CLOSE_MODAL")} data-testid="trainer_attendance-trainerattendancemodal-button_1">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit(handleFormSubmit, handleInvalid)} className="p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1 min-h-0" data-testid="trainer_attendance-trainerattendancemodal-form_2">
          <input type="hidden" {...register('type')} value={TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER} />

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="attendance-member-selector" className="block text-sm font-medium text-text-secondary">{t('TEXT_SELECT_MEMBER_095554')}</label>
              {members.length > 0 && !membersLoading && !membersError && (
                <div className="flex items-center bg-input p-0.5 rounded-lg border border-border text-xs">
                  <button
                    type="button"
                    onClick={() => setMode('single')}
                    className={`min-h-11 px-2.5 py-1 rounded font-semibold motion-safe:transition-all cursor-pointer ${mode === 'single' ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-primary-text'}`}
                  >
                    {t('TEXT_MA_MODE_SINGLE')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('multi')}
                    className={`min-h-11 px-2.5 py-1 rounded font-semibold flex items-center gap-1 motion-safe:transition-all cursor-pointer ${mode === 'multi' ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-primary-text'}`}
                  >
                    <Users size={16} strokeWidth={2} aria-hidden="true" />
                    {t('TEXT_MA_MODE_CHECKBOXES', { count: selectedMemberIds.length })}
                  </button>
                </div>
              )}
            </div>

            {membersLoading ? (
              <p role="status" aria-live="polite" className="text-sm text-text-secondary py-2" data-testid="trainer_attendance-members-loading">{t('TEXT_LOADING_MEMBERS')}</p>
            ) : membersError ? (
              <div className="rounded-lg border border-danger bg-danger-bg p-3 text-sm" role="alert" data-testid="trainer_attendance-members-error">
                <p className="text-danger-text">{t('TEXT_UNABLE_TO_LOAD_MEMBERS')}</p>
                <button type="button" onClick={onRetryMembers} className="mt-2 min-h-11 rounded-md px-3 font-semibold underline text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid="trainer_attendance-members-retry">{t('TEXT_RETRY_MEMBER_LOOKUP')}</button>
              </div>
            ) : members.length === 0 ? (
              <p className="text-sm text-text-secondary py-2" data-testid="trainer_attendance-members-empty">{t('TEXT_NO_MEMBERS_AVAILABLE')}</p>
            ) : mode === 'multi' ? (
              <TrainerOperationsMemberAttendanceTraineeChecklist
                filteredMembers={filteredMembers}
                selectedMemberIds={selectedMemberIds}
                memberFilterText={memberFilterText}
                onFilterChange={setMemberFilterText}
                onToggleMember={toggleMemberCheckbox}
                onSelectAllFiltered={handleSelectAllFiltered}
                onClearAll={() => {
                  setSelectedMemberIds([]);
                  setValue('memberId', '', { shouldValidate: true });
                }}
              />
            ) : (
              <Controller
                name="memberId"
                control={control}
                render={({ field }) => (
                  <TrainerInfrastructureSearchableDropdown
                    options={members.map(m => ({ label: `${m.name}${m.phone ? ` (${TrainerAttendanceMaskSensitiveData(m.phone)})` : ''}`, value: m.id }))}
                    value={field.value ?? ''}
                    onChange={(val) => {
                      field.onChange(val);
                      setSelectedMemberIds(val ? [String(val)] : []);
                    }}
                    placeholder={t('TEXT_SEARCH_MEMBER')}
                    ariaLabel={t('TEXT_SEARCH_MEMBER')}
                    ariaInvalid={Boolean(errors.memberId)}
                    ariaDescribedBy={errors.memberId ? 'trainer-attendance-member-error' : undefined}
                    id="attendance-member-selector" testId="trainer_attendance-attendance-modal-search"/>
                )}
              />
            )}
            {errors.memberId && (
              <p id="trainer-attendance-member-error" className="text-danger-text text-xs mt-1" role="alert" data-testid="trainer_attendance_modal_form_error_state">{t(errors.memberId?.message || '')}</p>
            )}
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="attendance-date" className="block text-sm font-medium text-text-secondary mb-1">{t("TEXT_DATE")}</label>
              <input
                id="attendance-date"
                type="date"
                {...register('date')}
                aria-invalid={Boolean(errors.date)}
                aria-describedby={errors.date ? "trainer-attendance-date-error" : undefined}
                className={`min-h-11 w-full px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
                  errors.date ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
                } bg-input text-text-primary motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95`} data-testid="trainer_attendance-trainerattendancemodal-input_5"/>
              {errors.date && <p id="trainer-attendance-date-error" role="alert" className="text-danger-text text-xs mt-1" data-testid={"trainer_attendance-modal-error-state-134"}>{t(errors.date?.message || '')}</p>}
            </div>
            <div>
              <label htmlFor="attendance-check-in" className="block text-sm font-medium text-text-secondary mb-1">{t("TEXT_CHECK_IN_TIME")}</label>
              <input
                id="attendance-check-in"
                type="time"
                {...register('checkIn')}
                aria-invalid={Boolean(errors.checkIn)}
                aria-describedby={errors.checkIn ? "attendance-check-in-error" : undefined}
                className={`min-h-11 w-full px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
                  errors.checkIn ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
                } bg-input text-text-primary motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95`} data-testid="trainer_attendance-trainerattendancemodal-input_6"/>
              {errors.checkIn && <p id="attendance-check-in-error" role="alert" className="text-danger-text text-xs mt-1" data-testid={"trainer_attendance-modal-error-state-147"}>{t(errors.checkIn?.message || '')}</p>}
            </div>
            <div>
              <label htmlFor="attendance-check-out" className="block text-sm font-medium text-text-secondary mb-1">{t("TEXT_CHECK_OUT_TIME")}</label>
              <input
                id="attendance-check-out"
                type="time"
                {...register('checkOut')}
                aria-invalid={Boolean(errors.checkOut)}
                className="min-h-11 w-full px-3 py-2 border border-border-input rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95" data-testid="trainer_attendance-trainerattendancemodal-input_7"/>
            </div>
            <div>
              <label htmlFor="attendance-session-type" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_MA_SESSION_TYPE')}</label>
              <select
                id="attendance-session-type"
                {...register('sessionType')}
                className="min-h-11 w-full px-3 py-2 border border-border-input rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary cursor-pointer"
                data-testid="trainer_attendance-session-type-select"
              >
                <option value="PT">{t('TEXT_MA_SESSION_PT')}</option>
                <option value="General">{t('TEXT_MA_SESSION_GENERAL')}</option>
                <option value="Class">{t('TEXT_MA_SESSION_GROUP')}</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="attendance-notes" className="block text-sm font-medium text-text-secondary mb-1">{t("TEXT_NOTES")}</label>
              <input
                id="attendance-notes"
                type="text"
                maxLength={500}
                {...register('notes')}
                aria-invalid={Boolean(errors.notes)}
                placeholder={t("TEXT_OPTIONAL_NOTES")}
                className="min-h-11 w-full px-3 py-2 border border-border-input rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95" data-testid="trainer_attendance-trainerattendancemodal-input_8"/>
              {errors.notes && <p role="alert" className="text-danger-text text-xs mt-1">{t(errors.notes?.message || '')}</p>}
            </div>
          </div>

          <div className="sticky bottom-0 bg-overlay border-t border-border pt-3 flex flex-col-reverse sm:flex-row justify-end gap-3 z-10 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page px-4 py-2 border border-border rounded-lg font-medium text-text-secondary hover:text-primary-text hover:bg-primary-subtle motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="trainer_attendance-trainerattendancemodal-button_9">
              {t("TEXT_CANCEL")}</button>
            <button
              type="submit"
              disabled={saving || membersLoading || membersError || members.length === 0}
              className="min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-32 px-4 py-2 rounded-lg font-medium text-on-primary bg-primary flex items-center justify-center gap-2 hover:bg-primary-hover motion-safe:transition-all disabled:opacity-70 motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="trainer_attendance-attendance-modal_submit">
              {saving ? <><Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" strokeWidth={2} aria-hidden="true" /> {t("TEXT_SAVING")}</> : <><CheckCircle size={18} strokeWidth={2} aria-hidden="true" /> {mode === 'multi' && selectedMemberIds.length > 1 ? t('TEXT_MA_SUBMIT_BATCH', { count: selectedMemberIds.length }) : t("TEXT_SAVE_RECORD")}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

