// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useEffect, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';

import { EMPTY_INQUIRY_FORM } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline_form_defaults.constants';
import { useManagerInquiriesPipelineLogic } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineLogic';
import { useInquiryPlansQuery } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineQueries';
import { managerInquiriesFormSchema } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/schemas/manager_inquiries_pipeline_form.schemas';
import type { InquiryFormValues } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline_form.types';

const INQUIRY_FORM_FIELD_NAMES = new Set<keyof InquiryFormValues>(['name', 'phone', 'email', 'interest', 'status', 'source', 'notes']);

/**
 * @description Coordinates inquiry add/edit modal form state, plan options, follow-up notes, backend 400 validationErrors mapping, and unsaved-change guards.
 * @dependencies Uses useManagerInquiriesPipelineLogic, useInquiryPlansQuery, Zod schema, and unsaved-changes guard.
 * @edge-case Maps backend validationErrors inline and sets root alert without discarding dirty drafts on retry.
 */
export function useManagerInquiriesPipelineForm() {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');
  const logic = useManagerInquiriesPipelineLogic();
  const { data: plansData } = useInquiryPlansQuery();
  const plans = plansData ? plansData.map((p) => ({ label: p.name, value: p.name })) : [];
  const form = useForm<InquiryFormValues>({ resolver: zodResolver(managerInquiriesFormSchema), defaultValues: EMPTY_INQUIRY_FORM });
  const { reset, setError, clearErrors, formState: { isDirty } } = form;
  const [newNote, setNewNote] = useState('');
  const [prevModalState, setPrevModalState] = useState({ showModal: logic.showModal, editData: logic.editData });
  if (prevModalState.showModal !== logic.showModal || prevModalState.editData !== logic.editData) {
    setPrevModalState({ showModal: logic.showModal, editData: logic.editData });
    if (logic.showModal) {
      setNewNote('');
    }
  }

  // EFFECT: Synchronize RHF values whenever modal opens or target inquiry changes.
  useEffect(() => {
    if (!logic.showModal) return;
    const editLead = logic.editData as InquiryFormValues | null;
    const normalizedPhone = editLead?.phone ? editLead.phone.replace(/[\s-+]/g, '').slice(-10) : '';
    reset(editLead ? { ...editLead, ...(normalizedPhone ? { phone: normalizedPhone } : {}) } : EMPTY_INQUIRY_FORM);
  }, [reset, logic.editData, logic.showModal]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(logic.showModal && (isDirty || newNote.trim().length > 0));
  const handleClose = () => { void confirmAndClose(() => logic.setShowModal(false)); };
  const submit = form.handleSubmit(async (data) => {
    clearErrors('root');
    const payload = {
      ...data,
      ...(data.email ? {} : { email: undefined }),
      ...(data.notes ? {} : { notes: undefined }),
      followUpLogs: newNote.trim()
        ? [...(logic.editData?.followUpLogs || []), { date: new Date(), note: newNote.trim() }]
        : logic.editData?.followUpLogs || [],
    };
    try {
      await logic.saveInquiry(payload);
    } catch (error: unknown) {
      if (error instanceof ManagerInfrastructureDomainError && 'validationErrors' in error && Array.isArray(error.validationErrors)) {
        for (const item of error.validationErrors) {
          if (item && typeof item.field === 'string' && typeof item.message === 'string' && INQUIRY_FORM_FIELD_NAMES.has(item.field as keyof InquiryFormValues)) {
            setError(item.field as keyof InquiryFormValues, { type: 'server', message: item.message });
          }
        }
      }
      setError('root', { type: 'server', message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
    }
  });
  return { ...logic, plans, form, newNote, setNewNote, submit, handleClose };
}
