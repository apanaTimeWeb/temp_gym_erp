// RESPONSIBILITY: Zod validation schemas for raising support tickets, replying to tickets, and validating API payloads.
import { z } from 'zod';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '@/app/frontend_manager/manager_help_support/support_tickets/constants/manager_support_tickets.constants';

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

export const createSupportTicketSchema = z.object({
  subject: z.string().trim().min(5, 'Subject must be at least 5 characters').max(120, 'Subject is too long'),
  category: z.enum(TICKET_CATEGORIES),
  priority: z.enum(TICKET_PRIORITIES),
  description: z.string().trim().min(10, 'Please describe your request in at least 10 characters').max(2000, 'Description too long'),
});

export const replySupportTicketSchema = z.object({
  message: z.string().trim().min(2, 'Message cannot be empty').max(1000, 'Message too long'),
});

export type CreateSupportTicketFormValues = z.infer<typeof createSupportTicketSchema>;
export type ReplySupportTicketFormValues = z.infer<typeof replySupportTicketSchema>;
