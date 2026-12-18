import type { MemberFormValues } from '@/app/frontend_manager/manager_members/members_directory/schemas/manager_members_directory_form.schemas';

const EDIT_READONLY_FIELDS = [
  'totalAmount',
  'paidAmount',
  'pendingAmount',
  'joinDate',
  'expiryDate',
  'planId',
  'billingCycle',
  'customDays',
  'paymentMethod',
] as const;

/** Normalizes create/edit member payloads by deriving pending/advance balances or stripping immutable billing fields during edits. */
export function buildMemberMutationPayload(
  data: MemberFormValues,
  editId: string | null,
): Partial<MemberFormValues> & { pendingAmount?: number; advanceAmount?: number } {
  const payload: Partial<MemberFormValues> & { pendingAmount?: number; advanceAmount?: number } = { ...data };
  if (editId) {
    EDIT_READONLY_FIELDS.forEach((field) => { delete payload[field]; });
    return payload;
  }
  const total = data.totalAmount || 0;
  const paid = data.paidAmount || 0;
  payload.pendingAmount = paid <= total ? total - paid : 0;
  payload.advanceAmount = paid > total ? paid - total : 0;
  return payload;
}
