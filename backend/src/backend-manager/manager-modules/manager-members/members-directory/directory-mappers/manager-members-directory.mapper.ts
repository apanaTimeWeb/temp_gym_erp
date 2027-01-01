// RESPONSIBILITY: Pure mappers projecting TENANT_DB rows to FE populated Member and snapshot shapes (Rules 53, 89, 109).
// FLOW: Repositories -> map*ToWire -> API response (never emits plaintext Aadhaar).

import {
  mapDbMemberStatusToFe,
  mapDietGoalToType,
  toNonNegativeInt,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain';

import type {
  AttendanceSnapshotWire,
  DietPlanSnapshotWire,
  MemberWireData,
  PaymentSnapshotWire,
  PlanSnapshotWire,
  RawAttendanceRow,
  RawDietPlanRow,
  RawMemberRow,
  RawPaymentRow,
  RawPlanRow,
  RawWorkoutPlanRow,
  WorkoutSnapshotWire,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';

const toDateOnly = (val: Date | string | null | undefined, fb: string): string => {
  if (!val) return fb;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? fb : val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
};

const toIso = (val: Date | string | null | undefined): string => {
  if (!val) return '';
  const dt = val instanceof Date ? val : new Date(val);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString();
};

/** Maps membership_plans row to FE PlanSnapshot (integer minor units). */
export function mapPlanRowToWire(row: RawPlanRow): PlanSnapshotWire {
  const custom = toNonNegativeInt(row.price_custom_minor);
  const fee = toNonNegativeInt(row.joining_fee_minor);
  const taxBps = toNonNegativeInt(row.tax_rate_bps);
  return {
    id: row.id, name: row.name,
    price1Month: toNonNegativeInt(row.price_1_month_minor) || toNonNegativeInt(row.price_minor),
    price3Month: toNonNegativeInt(row.price_3_month_minor),
    price6Month: toNonNegativeInt(row.price_6_month_minor),
    price12Month: toNonNegativeInt(row.price_12_month_minor),
    ...(custom > 0 ? { priceCustom: custom } : {}),
    ...(fee > 0 ? { joiningFee: fee } : {}),
    ...(taxBps > 0 ? { taxRate: taxBps / 100 } : {}),
    ptSessionsIncluded: toNonNegativeInt(row.pt_sessions_included),
    freezeAllowed: Boolean(row.freeze_allowed),
  };
}

/** Maps payments row to FE PaymentSnapshot. */
export function mapPaymentRowToWire(row: RawPaymentRow): PaymentSnapshotWire {
  const u = String(row.status).toUpperCase();
  const status: PaymentSnapshotWire['status'] =
    u === 'PAID' || u === 'COMPLETED' || u === 'SETTLED' ? 'PAID' : u === 'FAILED' ? 'FAILED' : u === 'REFUNDED' || u === 'REVERSED' ? 'REFUNDED' : 'PENDING';
  return {
    id: row.id, amount: toNonNegativeInt(row.amount_minor), paidAt: toIso(row.paid_at ?? row.created_at),
    method: row.method, status, invoiceNumber: row.invoice_number ?? row.id,
  };
}

/** Maps attendance_records row to FE AttendanceSnapshot. */
export function mapAttendanceRowToWire(row: RawAttendanceRow): AttendanceSnapshotWire {
  return { id: row.id, date: toDateOnly(row.attendance_date, ''), checkIn: row.check_in_at ? toIso(row.check_in_at) : '', type: row.subject_type };
}

/** Maps diet_plans row to FE DietPlanSnapshot. */
export function mapDietRowToWire(row: RawDietPlanRow): DietPlanSnapshotWire {
  const meals = Array.isArray(row.plan_json?.meals) ? (row.plan_json.meals as DietPlanSnapshotWire['meals']) : [];
  return {
    id: row.id, name: row.title, description: row.description ?? '', type: mapDietGoalToType(row.goal),
    calories: toNonNegativeInt(row.calories_target), protein: toNonNegativeInt(row.protein_g),
    carbs: toNonNegativeInt(row.carbs_g), fats: toNonNegativeInt(row.fats_g), meals,
  };
}

/** Maps workout_plans row to FE WorkoutSnapshot. */
export function mapWorkoutRowToWire(row: RawWorkoutPlanRow): WorkoutSnapshotWire {
  const days = Array.isArray(row.plan_json?.days) ? (row.plan_json.days as WorkoutSnapshotWire['days']) : [];
  return { id: row.id, name: row.title, description: row.duration, level: row.level, daysPerWeek: toNonNegativeInt(row.days_count), goal: row.goal ?? '', days };
}

/** Maps TENANT_DB.members row to FE Member wire shape (Aadhaar strictly omitted). */
export function mapMemberRowToWire(row: RawMemberRow, todayDate: string): MemberWireData {
  const due = toNonNegativeInt(row.cached_due_minor);
  const createdIso = toIso(row.created_at);
  const joinDate = toDateOnly(row.joined_date ?? row.sub_start_date, createdIso.slice(0, 10));
  return {
    id: row.id, name: row.full_name, email: row.email ?? '', phone: row.phone, gender: row.gender ?? 'OTHER',
    ...(row.address ? { address: row.address } : {}),
    branch: row.branch_name ?? '', planId: row.plan_id ?? '', billingCycle: 'MONTHLY',
    status: mapDbMemberStatusToFe(row.status, due), joinDate, expiryDate: toDateOnly(row.sub_end_date, joinDate || todayDate),
    paidAmount: toNonNegativeInt(row.cached_paid_minor), pendingAmount: due,
    ...(row.photo_url ? { photo: row.photo_url } : {}), createdAt: createdIso,
    ...(row.date_of_birth ? { dateOfBirth: toDateOnly(row.date_of_birth, '') } : {}),
    ...(row.referral_source ? { acquisitionSource: row.referral_source } : {}),
    ...(row.assigned_diet_id ? { assignedDietId: row.assigned_diet_id } : {}),
    ...(row.assigned_workout_id ? { assignedWorkoutId: row.assigned_workout_id } : {}),
    ...(row.medical_history ? { medicalHistory: row.medical_history } : {}),
    ...(row.freeze_until ? { freezeUntil: toDateOnly(row.freeze_until, '') } : {}),
    ...(row.emergency_contact_name && row.emergency_contact_phone
      ? { emergencyContact: { name: row.emergency_contact_name, phone: row.emergency_contact_phone } } : {}),
    ...(row.blood_group ? { bloodGroup: row.blood_group } : {}),
    membershipNumber: row.member_code, isBlacklisted: row.status === 'BLACKLISTED',
  };
}
