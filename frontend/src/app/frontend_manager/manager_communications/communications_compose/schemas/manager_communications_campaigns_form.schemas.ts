// RESPONSIBILITY: Defines Zod validation rules and localized schema builder for the campaign composer form.
import { z } from 'zod';

import {
  COMPOSE_MESSAGE_MAX_LENGTH,
  COMPOSE_SUBJECT_MAX_LENGTH,
  COMPOSE_TITLE_MAX_LENGTH,
} from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.api';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_CHANNEL_VALUES } from '@/app/frontend_manager/manager_communications/communications_compose/constants/manager_communications_campaigns.constants';

export interface ComposeValidationMessages {
  titleRequired: string;
  titleMax: string;
  segmentRequired: string;
  messageRequired: string;
  messageMax: string;
  subjectRequired: string;
  subjectMax: string;
}

const DEFAULT_MESSAGES: ComposeValidationMessages = {
  titleRequired: 'Campaign title is required',
  titleMax: `Campaign title cannot exceed ${COMPOSE_TITLE_MAX_LENGTH} characters`,
  segmentRequired: 'Segment is required',
  messageRequired: 'Message body is required',
  messageMax: `Message body cannot exceed ${COMPOSE_MESSAGE_MAX_LENGTH} characters`,
  subjectRequired: 'Email subject is required',
  subjectMax: `Email subject cannot exceed ${COMPOSE_SUBJECT_MAX_LENGTH} characters`,
};

export function createManagerCommunicationsFormSchema(messages: ComposeValidationMessages = DEFAULT_MESSAGES) {
  return z.object({
    title: z.string().trim().min(2, messages.titleRequired).max(COMPOSE_TITLE_MAX_LENGTH, messages.titleMax),
    channel: z.enum(MANAGER_COMMUNICATIONS_CAMPAIGNS_CHANNEL_VALUES),
    segment: z.string().min(1, messages.segmentRequired),
    message: z.string().trim().min(1, messages.messageRequired).max(COMPOSE_MESSAGE_MAX_LENGTH, messages.messageMax),
    subject: z.string().max(COMPOSE_SUBJECT_MAX_LENGTH, messages.subjectMax).optional(),
  }).superRefine((values, context) => {
    if (values.channel === 'email' && !values.subject?.trim()) {
      context.addIssue({ code: 'custom', path: ['subject'], message: messages.subjectRequired });
    }
  });
}

export const managerCommunicationsFormSchema = createManagerCommunicationsFormSchema();
