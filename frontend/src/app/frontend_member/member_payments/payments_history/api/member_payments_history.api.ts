// RESPONSIBILITY: API client for Member Payments using canonical apiFetch<T> and Zod validation.
import { apiFetch } from '@/lib/api';

import { MEMBER_PAYMENTS_HISTORY_API } from '@/app/frontend_member/member_payments/payments_history/config/member_payments_history.url_config';
import { memberPaymentsListSchema } from '@/app/frontend_member/member_payments/payments_history/schemas/member_payments_history.schemas';

import type { MemberPaymentItem } from '@/app/frontend_member/member_payments/payments_history/types/member_payments_history.types';
import type { ApiResponse } from '@/lib/api';

export async function fetchMemberPayments(): Promise<ApiResponse<MemberPaymentItem[]>> {
  return apiFetch<MemberPaymentItem[]>(MEMBER_PAYMENTS_HISTORY_API.LIST, {
    method: 'GET',
    dataSchema: memberPaymentsListSchema,
  });
}
