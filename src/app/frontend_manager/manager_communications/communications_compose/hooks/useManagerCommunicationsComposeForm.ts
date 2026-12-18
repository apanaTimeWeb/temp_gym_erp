// DATA FLOW: URL/local UI state or feature input → feature hook → RHF + Zod form + compose logic → observable UI result.
'use client';
import { useEffect } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';

import { COMM_MESSAGE_TEMPLATES } from '@/app/frontend_manager/manager_communications/communications_compose/constants/manager_communications_campaigns_shared.constants';
import { useManagerCommunicationsCampaignsLogic } from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeLogic';
import { managerCommunicationsFormSchema } from '@/app/frontend_manager/manager_communications/communications_compose/schemas/manager_communications_campaigns_form.schemas';
import type { CommFormValues } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_campaigns_form.types';
import type { CommSegment } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

/**
 * @description Coordinates the campaign composer form with Zod validation, unsaved-changes guard, and reset on verified dispatch.
 * @dependencies Uses useManagerCommunicationsCampaignsLogic, RHF + Zod schema, and unsaved changes guard.
 * @edge-case Resets form state only when campaign dispatch succeeds; retains draft on validation or transport failures.
 */
export function useManagerCommunicationsCampaignsForm() {
  const logic = useManagerCommunicationsCampaignsLogic();
  const { selectedChannel, selectedSegment, templateDefaults, handleSegmentChange } = logic;

  const form = useForm<CommFormValues>({
    resolver: zodResolver(managerCommunicationsFormSchema),
    defaultValues: {
      title: '',
      channel: selectedChannel,
      segment: selectedSegment,
      message: templateDefaults.message,
      subject: templateDefaults.subject,
    },
  });

  // EFFECT: Sync externally toggled channel/segment state from the store into the form values.
  useEffect(() => {
    form.setValue('channel', selectedChannel);
    form.setValue('segment', selectedSegment);
  }, [form, selectedChannel, selectedSegment]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(form.formState.isDirty && !logic.sending);

  const applyTemplate = (segment: CommSegment) => {
    const tpl = COMM_MESSAGE_TEMPLATES[segment];
    form.setValue('segment', segment, { shouldDirty: true });
    form.setValue('title', tpl.subject, { shouldDirty: true });
    form.setValue('subject', tpl.subject, { shouldDirty: true });
    form.setValue('message', tpl.message, { shouldDirty: true });
    handleSegmentChange(segment);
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
  });

  const handleCancel = () => {
    void confirmAndClose(() => form.reset());
  };

  return { ...logic, form, applyTemplate, submit, handleCancel };
}
