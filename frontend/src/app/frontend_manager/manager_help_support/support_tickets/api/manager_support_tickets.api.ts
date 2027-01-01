// RESPONSIBILITY: Live backend API client for Manager Support Tickets endpoints with Zod validation and idempotency support.
import { z } from 'zod';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { MANAGER_SUPPORT_TICKETS_API } from '@/app/frontend_manager/manager_help_support/support_tickets/config/manager_support_tickets.url_config';
import {
  supportTicketKPIsSchema,
  supportTicketSchema,
  type CreateSupportTicketFormValues,
  type ReplySupportTicketFormValues,
} from '@/app/frontend_manager/manager_help_support/support_tickets/schemas/manager_support_tickets.schemas';
import type { SupportTicket, SupportTicketKPIs } from '@/app/frontend_manager/manager_help_support/support_tickets/types/manager_support_tickets.types';

export const ManagerSupportTicketsApi = {
  fetchTickets: async (status?: string, category?: string): Promise<ApiResponse<SupportTicket[]>> => {
    const query = new URLSearchParams();
    if (status && status !== 'ALL') query.set('status', status);
    if (category && category !== 'ALL') query.set('category', category);
    const qs = query.toString();
    const url = qs ? `${MANAGER_SUPPORT_TICKETS_API.TICKETS}?${qs}` : MANAGER_SUPPORT_TICKETS_API.TICKETS;
    return apiFetch<SupportTicket[]>(url, {
      dataSchema: z.array(supportTicketSchema),
    });
  },

  fetchKPIs: async (): Promise<ApiResponse<SupportTicketKPIs>> =>
    apiFetch<SupportTicketKPIs>(MANAGER_SUPPORT_TICKETS_API.STATS, {
      dataSchema: supportTicketKPIsSchema,
    }),

  createTicket: async (
    values: CreateSupportTicketFormValues,
    idempotencyKey: string,
  ): Promise<ApiResponse<SupportTicket>> =>
    apiFetch<SupportTicket>(MANAGER_SUPPORT_TICKETS_API.TICKETS, {
      method: 'POST',
      body: JSON.stringify(values),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: supportTicketSchema,
    }),

  sendReply: async (
    ticketId: string,
    values: ReplySupportTicketFormValues,
    idempotencyKey: string,
  ): Promise<ApiResponse<SupportTicket>> =>
    apiFetch<SupportTicket>(MANAGER_SUPPORT_TICKETS_API.REPLY(ticketId), {
      method: 'POST',
      body: JSON.stringify(values),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: supportTicketSchema,
    }),
};
