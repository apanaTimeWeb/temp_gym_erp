// DATA FLOW: Campaign composer inputs → localized RHF + Zod validation + focus/scroll on invalid → idempotent dispatch.
'use client';
import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type FieldErrors } from 'react-hook-form';
import { useTranslations } from 'next-intl';

import {
  COMPOSE_MESSAGE_MAX_LENGTH,
  COMPOSE_SUBJECT_MAX_LENGTH,
  COMPOSE_TITLE_MAX_LENGTH,
} from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.api';
import { COMM_MESSAGE_TEMPLATES } from '@/app/frontend_manager/manager_communications/communications_compose/constants/manager_communications_campaigns_shared.constants';
import { useManagerCommunicationsCampaignsLogic } from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeLogic';
import { useManagerCommunicationsComposeUnsavedGuard } from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeUnsavedGuard';
import { createManagerCommunicationsFormSchema } from '@/app/frontend_manager/manager_communications/communications_compose/schemas/manager_communications_campaigns_form.schemas';
import type { CommFormValues } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_campaigns_form.types';
import type { CommSegment } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

const FIELD_ELEMENT_IDS: Record<'title' | 'subject' | 'message', string> = {
  title: 'manager-communications-title',
  subject: 'manager-communications-subject',
  message: 'manager-communications-message',
};

/**
 * @description Coordinates the campaign composer form with localized Zod validation, focus/scroll to topmost invalid field, unsaved-changes guard, and reset on success.
 */
export function useManagerCommunicationsCampaignsForm() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const logic = useManagerCommunicationsCampaignsLogic();
  const { selectedChannel, selectedSegment, templateDefaults, handleSegmentChange } = logic;

  const schema = useMemo(() => createManagerCommunicationsFormSchema({
    titleRequired: t('COPY_COMPOSE_VAL_TITLE_REQUIRED'),
    titleMax: t('COPY_COMPOSE_VAL_TITLE_MAX', { max: COMPOSE_TITLE_MAX_LENGTH }),
    segmentRequired: t('COPY_COMPOSE_VAL_SEGMENT_REQUIRED'),
    messageRequired: t('COPY_COMPOSE_VAL_MESSAGE_REQUIRED'),
    messageMax: t('COPY_COMPOSE_VAL_MESSAGE_MAX', { max: COMPOSE_MESSAGE_MAX_LENGTH }),
    subjectRequired: t('COPY_COMPOSE_VAL_SUBJECT_REQUIRED'),
    subjectMax: t('COPY_COMPOSE_VAL_SUBJECT_MAX', { max: COMPOSE_SUBJECT_MAX_LENGTH }),
  }), [t]);

  const form = useForm<CommFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      channel: selectedChannel,
      segment: selectedSegment,
      message: templateDefaults.message,
      subject: templateDefaults.subject,
    },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  // EFFECT: Sync externally toggled channel/segment state from the store into the form values.
  useEffect(() => {
    form.setValue('channel', selectedChannel);
    form.setValue('segment', selectedSegment);
  }, [form, selectedChannel, selectedSegment]);

  const { confirmAndClose } = useManagerCommunicationsComposeUnsavedGuard(form.formState.isDirty && !logic.sending);

  const applyTemplate = (segment: CommSegment) => {
    const tpl = COMM_MESSAGE_TEMPLATES[segment];
    form.setValue('segment', segment, { shouldDirty: true });
    form.setValue('title', tpl.subject, { shouldDirty: true });
    form.setValue('subject', tpl.subject, { shouldDirty: true });
    form.setValue('message', tpl.message, { shouldDirty: true });
    handleSegmentChange(segment);
  };

  const onInvalidSubmit = (fieldErrors: FieldErrors<CommFormValues>) => {
    const firstField: 'title' | 'subject' | 'message' | null = fieldErrors.title
      ? 'title'
      : fieldErrors.subject
        ? 'subject'
        : fieldErrors.message
          ? 'message'
          : null;
    if (!firstField) return;
    const node = document.getElementById(FIELD_ELEMENT_IDS[firstField]);
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    form.setFocus(firstField);
  };

  const submit = form.handleSubmit(async (values) => {
    const ok = await logic.handleSend({
      ...values,
      segment: values.segment as CommSegment,
      subject: values.subject ?? '',
    });
    if (ok) {
      form.reset({
        title: '',
        channel: selectedChannel,
        segment: selectedSegment,
        message: COMM_MESSAGE_TEMPLATES[selectedSegment].message,
        subject: COMM_MESSAGE_TEMPLATES[selectedSegment].subject,
      });
    }
  }, onInvalidSubmit);

  const handleCancel = () => {
    void confirmAndClose(() => form.reset());
  };

  return { ...logic, form, applyTemplate, submit, handleCancel };
}
