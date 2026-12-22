// RESPONSIBILITY: Owns the communications_compose API client boundary with Zod request/response validation.
import { z } from 'zod';

import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/api';

import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_compose/config/manager_communications_communications_compose.url_config';
import {
  COMM_CHANNEL_VALUES,
  COMM_SEGMENT_VALUES,
} from '@/app/frontend_manager/manager_communications/communications_compose/constants/manager_communications_campaigns_shared.constants';
import {
  commCampaignSchema,
  commRecipientSchema,
} from '@/app/frontend_manager/manager_communications/communications_compose/schemas/manager_communications_communications_compose.schemas';
import type {
  CommCampaign,
  CommFormValues,
  CommRecipient,
  CommSegment,
} from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

export const COMPOSE_TITLE_MAX_LENGTH = 120;
export const COMPOSE_SUBJECT_MAX_LENGTH = 160;
export const COMPOSE_MESSAGE_MAX_LENGTH = 2000;

export const sendCampaignRequestSchema = z.object({
  title: z.string().trim().min(2).max(COMPOSE_TITLE_MAX_LENGTH),
  channel: z.enum(COMM_CHANNEL_VALUES),
  segment: z.enum(COMM_SEGMENT_VALUES),
  message: z.string().trim().min(1).max(COMPOSE_MESSAGE_MAX_LENGTH),
  subject: z.string().max(COMPOSE_SUBJECT_MAX_LENGTH).optional(),
  recipientCount: z.number().int().nonnegative(),
  segmentLabel: z.string().trim().min(1).max(120),
}).superRefine((val, ctx) => {
  if (val.channel === 'email' && !val.subject?.trim()) {
    ctx.addIssue({ code: 'custom', path: ['subject'], message: 'Email subject is required' });
  }
});

/**
 * @description Provides the ManagerCommunicationsCampaignsApi implementation for the communications_compose leaf.
 * @dependencies @/lib/api, local URL config, and local Zod schemas.
 * @edge-case Validates both outgoing campaign request DTO bounds and incoming ApiResponse payloads.
 */
export const ManagerCommunicationsCampaignsApi = {
  fetchSegmentRecipients: async (segment: CommSegment): Promise<ApiResponse<CommRecipient[]>> => {
    return apiFetch(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.SEGMENT(segment), { dataSchema: z.array(commRecipientSchema) });
  },

  sendCampaign: async (
    payload: CommFormValues & { recipientCount: number; segmentLabel: string },
    idempotencyKey: string,
  ): Promise<ApiResponse<CommCampaign>> => {
    const validatedPayload = sendCampaignRequestSchema.parse(payload);
    return apiFetch(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS, {
      method: 'POST',
      body: JSON.stringify(validatedPayload),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: commCampaignSchema,
    });
  },
};
