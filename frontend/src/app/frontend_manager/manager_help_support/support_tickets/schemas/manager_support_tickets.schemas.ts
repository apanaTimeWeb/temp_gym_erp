// RESPONSIBILITY: Zod validation schemas for raising support tickets, replying to tickets, and validating API payloads.
import { z } from 'zod';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '@/app/frontend_manager/manager_help_support/support_tickets/constants/manager_support_tickets.constants';

export const TICKET_SUBJECT_MIN_LENGTH = 5;
export const TICKET_SUBJECT_MAX_LENGTH = 120;
export const TICKET_DESCRIPTION_MIN_LENGTH = 10;
export const TICKET_DESCRIPTION_MAX_LENGTH = 2000;
export const TICKET_REPLY_MIN_LENGTH = 2;
export const TICKET_REPLY_MAX_LENGTH = 1000;

export const ticketMessageSchema = z.object({
  id: z.string(),
  senderRole: z.enum(['MANAGER', 'ADMIN', 'SUPERADMIN']),
  senderName: z.string(),
  message: z.string(),
  sentAt: z.string(),
  attachments: z.array(z.string()).optional(),
});

export const supportTicketSchema = z.object({
  id: z.string(),
  ticketNumber: z.string(),
  subject: z.string(),
  category: z.enum(TICKET_CATEGORIES),
  priority: z.enum(TICKET_PRIORITIES),
  status: z.enum(TICKET_STATUSES),
  createdAt: z.string(),
  updatedAt: z.string(),
  description: z.string(),
  messages: z.array(ticketMessageSchema),
});

export const supportTicketKPIsSchema = z.object({
  totalTickets: z.number().int().nonnegative(),
  openTickets: z.number().int().nonnegative(),
  inProgressTickets: z.number().int().nonnegative(),
  resolvedTickets: z.number().int().nonnegative(),
});

export interface CreateSupportTicketValidationMessages {
  subjectMin: string;
  subjectMax: string;
  descriptionMin: string;
  descriptionMax: string;
}

export interface ReplySupportTicketValidationMessages {
  replyMin: string;
  replyMax: string;
}

export function buildCreateSupportTicketSchema(messages: CreateSupportTicketValidationMessages) {
  return z.object({
    subject: z.string().trim().min(TICKET_SUBJECT_MIN_LENGTH, messages.subjectMin).max(TICKET_SUBJECT_MAX_LENGTH, messages.subjectMax),
    category: z.enum(TICKET_CATEGORIES),
    priority: z.enum(TICKET_PRIORITIES),
    description: z.string().trim().min(TICKET_DESCRIPTION_MIN_LENGTH, messages.descriptionMin).max(TICKET_DESCRIPTION_MAX_LENGTH, messages.descriptionMax),
  });
}

export function buildReplySupportTicketSchema(messages: ReplySupportTicketValidationMessages) {
  return z.object({
    message: z.string().trim().min(TICKET_REPLY_MIN_LENGTH, messages.replyMin).max(TICKET_REPLY_MAX_LENGTH, messages.replyMax),
  });
}

export const createSupportTicketSchema = buildCreateSupportTicketSchema({
  subjectMin: 'Subject must be at least 5 characters',
  subjectMax: 'Subject is too long',
  descriptionMin: 'Please describe your request in at least 10 characters',
  descriptionMax: 'Description too long',
});

export const replySupportTicketSchema = buildReplySupportTicketSchema({
  replyMin: 'Message cannot be empty',
  replyMax: 'Message too long',
});

export type CreateSupportTicketFormValues = z.infer<typeof createSupportTicketSchema>;
export type ReplySupportTicketFormValues = z.infer<typeof replySupportTicketSchema>;
