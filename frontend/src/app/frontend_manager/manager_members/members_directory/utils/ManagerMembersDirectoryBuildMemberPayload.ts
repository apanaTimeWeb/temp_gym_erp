import type { MemberFormValues } from '@/app/frontend_manager/manager_members/members_directory/schemas/manager_members_directory_form.schemas';

const EDIT_READONLY_FIELDS = [
  'totalAmount',
  'paidAmount',
  'pendingAmount',
  'advanceAmount',
  'joinDate',
  'expiryDate',
  'planId',
  'billingCycle',
  'customDays',
  'paymentMethod',
] as const;

export type CanonicalApiBillingCycle = 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY' | 'CUSTOM';

/** Maps FE and legacy billing-cycle labels to canonical BE CreateManagerMemberDto/RenewMemberDto values. */
export function normalizeMemberBillingCycleForApi(cycle?: string): CanonicalApiBillingCycle {
  const normalized = (cycle ?? 'MONTHLY').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (normalized === 'QUARTERLY' || normalized === 'THREE_MONTHS' || normalized === '3_MONTH') return 'QUARTERLY';
  if (normalized === 'HALF_YEARLY' || normalized === 'SIX_MONTHS' || normalized === 'SEMIANNUAL' || normalized === '6_MONTH') {
    return 'HALF_YEARLY';
  }
  if (normalized === 'YEARLY' || normalized === 'TWELVE_MONTHS' || normalized === 'ANNUAL' || normalized === '12_MONTH') {
    return 'YEARLY';
  }
  if (normalized === 'CUSTOM') return 'CUSTOM';
  return 'MONTHLY';
}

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

/** Builds a strictly whitelisted CreateManagerMemberDto payload matching the backend ValidationPipe contract. */
export function buildCreateMemberApiPayload(
  data: Partial<MemberFormValues>,
  paidAmountMinor: number | undefined,
  defaultStatus: 'ACTIVE',
): Record<string, unknown> {
  const billingCycle = normalizeMemberBillingCycleForApi(data.billingCycle);
  return {
    name: data.name,
    ...(data.email ? { email: data.email } : {}),
    phone: data.phone,
    ...(data.gender ? { gender: data.gender } : {}),
    ...(data.address ? { address: data.address } : {}),
    ...(data.aadhaar ? { aadhaar: data.aadhaar } : {}),
    ...(data.medicalHistory ? { medicalHistory: data.medicalHistory } : {}),
    ...(data.planId ? { planId: data.planId } : {}),
    billingCycle,
    ...(billingCycle === 'CUSTOM' && data.customDays && data.customDays > 0 ? { customDays: data.customDays } : {}),
    ...(paidAmountMinor !== undefined ? { paidAmount: paidAmountMinor } : {}),
    ...(data.paymentMethod ? { paymentMethod: data.paymentMethod } : {}),
    ...(data.joinDate ? { joinDate: data.joinDate } : {}),
    status: defaultStatus,
  };
}

/** Builds a strictly whitelisted UpdateManagerMemberDto payload stripping read-only/derived fields. */
export function buildUpdateMemberApiPayload(data: Partial<MemberFormValues>): Record<string, unknown> {
  const clean: Record<string, unknown> = { ...data };
  EDIT_READONLY_FIELDS.forEach((field) => { delete clean[field]; });
  return clean;
}
