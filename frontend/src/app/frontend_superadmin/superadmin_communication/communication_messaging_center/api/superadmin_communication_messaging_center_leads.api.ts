// RESPONSIBILITY: Typed API client for Superadmin public_bookings and public_contacts leads viewer (Rule 59).
// DATA FLOW: PublicLeadsPanel -> apiFetch<T> + Zod validation -> /api/v1/superadmin/messaging/public-{bookings,contacts}.

import { z } from 'zod';

import { apiFetch, type ApiResponse } from '@/lib/api';

import { SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/config/superadmin_communication_messaging_center.url_config';

export const publicBookingLeadSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  bookingDate: z.string(),
  bookingType: z.string(),
  status: z.string(),
  createdAt: z.string(),
});

export const publicContactLeadSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  message: z.string(),
  status: z.string(),
  createdAt: z.string(),
});

const leadDecisionSchema = z.object({ id: z.string(), status: z.string() });

export type PublicBookingLead = z.infer<typeof publicBookingLeadSchema>;
export type PublicContactLead = z.infer<typeof publicContactLeadSchema>;

export async function fetchPublicBookings(status?: string): Promise<ApiResponse<PublicBookingLead[]>> {
  const qs = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch<PublicBookingLead[]>(`${SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API.PUBLIC_BOOKINGS}${qs}`, {
    method: 'GET',
    dataSchema: z.array(publicBookingLeadSchema),
  });
}

export async function fetchPublicContacts(status?: string): Promise<ApiResponse<PublicContactLead[]>> {
  const qs = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch<PublicContactLead[]>(`${SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API.PUBLIC_CONTACTS}${qs}`, {
    method: 'GET',
    dataSchema: z.array(publicContactLeadSchema),
  });
}

export async function updatePublicBookingStatus(
  id: string,
  status: 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED',
  idempotencyKey: string,
): Promise<ApiResponse<{ id: string; status: string }>> {
  return apiFetch<{ id: string; status: string }>(SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API.PUBLIC_BOOKING_BY_ID(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ status }),
    dataSchema: leadDecisionSchema,
  });
}

export async function updatePublicContactStatus(
  id: string,
  status: 'NEW' | 'REVIEWED' | 'RESOLVED',
  idempotencyKey: string,
): Promise<ApiResponse<{ id: string; status: string }>> {
  return apiFetch<{ id: string; status: string }>(SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API.PUBLIC_CONTACT_BY_ID(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ status }),
    dataSchema: leadDecisionSchema,
  });
}
