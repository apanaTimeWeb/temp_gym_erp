"use client";
// RESPONSIBILITY: Owns React Hook Form state, validation lifecycle, unsaved-change protection, and audience/branch selection logic for AdminAnnouncementsModal.
// DATA FLOW: Store draft → React Hook Form → Zod validation → AdminAnnouncementsLogic mutation → TanStack Query invalidation.

/**
 * @description useAdminAnnouncementsModalForm owns announcement form state, validation, and submit intent for the modal.
 * @dependencies Consumes only the owning module form/schema/mutation contract.
 * @edge-case Preserves validation, cancel, and failed-submit recovery without leaking business state.
 */

import { useCallback, useEffect, useMemo } from 'react';
import type { Path } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminAnnouncementsApi } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/api/admin_communication_notices_and_announcements_api';
import { ADMIN_ANNOUNCEMENTS_QUERY_KEYS } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/constants/AdminCommunicationNoticesAndAnnouncementsQueryKeys';
import { useAdminAnnouncementsLogic } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/hooks/useAdminCommunicationNoticesAndAnnouncementsLogic';
import { useAdminAnnouncementsStore } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/state/useAdminCommunicationNoticesAndAnnouncementsStore';
import { useAdminAnnouncementsUnsavedChangesGuard } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/hooks/useAdminCommunicationNoticesAndAnnouncementsUnsavedChangesGuard';
import { announcementFormValuesSchema } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/schemas/AdminCommunicationNoticesAndAnnouncementsSchemas';
import { EMPTY_ANNOUNCEMENT_FORM } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/constants/AdminCommunicationNoticesAndAnnouncementsConstants';
import type { AnnouncementFormValues } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/types/AdminCommunicationNoticesAndAnnouncementsTypes';
import { applyAdminCommunicationNoticesAndAnnouncementsApiValidationErrors } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/utils/AdminCommunicationNoticesAndAnnouncementsApiResponse';

/** Owns the announcements modal form lifecycle and exposes view-ready React Hook Form controls. */
export function useAdminAnnouncementsModalForm() {
  const { showModal, setShowModal, editingAnnouncementId, saveAnnouncement, saving, abandonDraftIntent } = useAdminAnnouncementsLogic();
  const { form: storeForm } = useAdminAnnouncementsStore();
  const { register, handleSubmit, control, reset, getValues, setValue, setError, setFocus, formState: { errors, isDirty } } = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementFormValuesSchema),
    defaultValues: storeForm ?? EMPTY_ANNOUNCEMENT_FORM,
    shouldFocusError: true,
  });
  const { confirmDiscardIfDirty } = useAdminAnnouncementsUnsavedChangesGuard(isDirty);

  const { user } = usePermissions();
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }),
    [user?.tenantId, user?.id],
  );
  const branchesQuery = useQuery({
    queryKey: ADMIN_ANNOUNCEMENTS_QUERY_KEYS.scopedKey(tenantScope, 'branch_options'),
    queryFn: () => AdminAnnouncementsApi.fetchBranches(),
    enabled: showModal,
    staleTime: 60_000,
  });
  const branchOptions = useMemo(
    () => (branchesQuery.data?.data ?? []).map((b) => ({ value: b.id, label: b.name })),
    [branchesQuery.data?.data],
  );

  // EFFECT: Rehydrates the form whenever the modal opens with a create/edit draft from the feature store.
  useEffect(() => {
    if (showModal) reset(storeForm ?? EMPTY_ANNOUNCEMENT_FORM);
  }, [reset, showModal, storeForm]);

  // EFFECT: Replaces stale/mock branch defaults with the authenticated gym's real branches when creating/editing.
  useEffect(() => {
    if (!showModal || branchOptions.length === 0) return;
    const validIds = new Set(branchOptions.map((o) => o.value));
    const current = getValues('gymIds') ?? [];
    const filtered = current.filter((id) => validIds.has(id));
    if (filtered.length === 0) {
      setValue('gymIds', [branchOptions[0]!.value], { shouldDirty: false, shouldValidate: true });
    } else if (filtered.length !== current.length) {
      setValue('gymIds', filtered, { shouldDirty: false, shouldValidate: true });
    }
  }, [branchOptions, getValues, setValue, showModal]);

  const handleClose = useCallback(async () => {
    if (await confirmDiscardIfDirty()) {
      abandonDraftIntent?.();
      setShowModal(false);
    }
  }, [abandonDraftIntent, confirmDiscardIfDirty, setShowModal]);

  const toggleArrayValue = useCallback(<T extends string>(items: T[], value: T): T[] => {
    return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
  }, []);

  const saveAnnouncementWithValidation = useCallback((data: AnnouncementFormValues) => {
    saveAnnouncement(data, (error) => {
      const values = getValues();
      const applied = applyAdminCommunicationNoticesAndAnnouncementsApiValidationErrors(error, values, setError);
      if (applied && error && typeof error === 'object' && 'validationErrors' in error) {
        const firstIssue = (error as { validationErrors?: Array<{ field?: string }> }).validationErrors?.[0]?.field;
        if (firstIssue && Object.prototype.hasOwnProperty.call(values, firstIssue)) {
          setFocus(firstIssue as Path<AnnouncementFormValues>);
        }
      }
    });
  }, [getValues, saveAnnouncement, setError, setFocus]);

  return {
    showModal,
    editingAnnouncementId,
    saving,
    isEdit: Boolean(editingAnnouncementId),
    register,
    handleSubmit,
    control,
    errors,
    handleClose,
    saveAnnouncement: saveAnnouncementWithValidation,
    toggleArrayValue,
    branchOptions,
  };
}
