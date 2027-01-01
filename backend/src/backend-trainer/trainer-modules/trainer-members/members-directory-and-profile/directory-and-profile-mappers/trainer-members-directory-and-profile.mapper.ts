// RESPONSIBILITY: Maps raw TENANT_DB rows into safe FE wire DTOs without leaking encrypted PII (Rules 35, 70, 71, 89).
// FLOW: Repositories -> Raw rows -> TrainerMembersMapper -> Wire DTOs.

import {
  bpsToPercent,
  deriveBillingCycle,
  gramsToKg,
  mapAttendanceStatusCode,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-domain/trainer-members-directory-and-profile.domain';

import type {
  RawDietPlanRow,
  RawMemberAttendanceRow,
  RawMemberProgressRow,
  RawTrainerMemberRow,
  RawTrainerNoteRow,
  RawWorkoutPlanRow,
  TrainerDietSnapshotWire,
  TrainerMemberAttendanceDayWire,
  TrainerMemberProgressEntryWire,
  TrainerMemberWireData,
  TrainerWorkoutSnapshotWire,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';

const toIsoUtc = (v: Date | string): string => (v instanceof Date ? v.toISOString() : new Date(v).toISOString());
const toOptionalNum = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const toMeals = (json: Record<string, unknown> | null): Array<string | Record<string, unknown>> | undefined => {
  const raw = json?.['meals'];
  return Array.isArray(raw) ? raw.filter((x): x is string | Record<string, unknown> => typeof x === 'string' || (typeof x === 'object' && x !== null)) : undefined;
};
const toExercises = (json: Record<string, unknown> | null): Array<Record<string, unknown>> | undefined => {
  const raw = json?.['exercises'];
  return Array.isArray(raw) ? raw.filter((x): x is Record<string, unknown> => typeof x === 'object' && x !== null) : undefined;
};

/** Pure mappers keeping SQL row shapes strictly inside the repository/mapper boundary. */
export const TrainerMembersMapper = {
  /** Maps joined member row + optional notes into FE TrainerMembersMemberSchema shape. */
  toMemberWire(row: RawTrainerMemberRow, notes?: RawTrainerNoteRow[]): TrainerMemberWireData {
    const emergencyParts = [row.emergency_contact_name, row.emergency_contact_phone].filter(Boolean);
    const assignedDiet: TrainerDietSnapshotWire | undefined = row.assigned_diet_id && row.assigned_diet_title
      ? { id: row.assigned_diet_id, name: row.assigned_diet_title, goal: row.assigned_diet_goal ?? undefined, calories: row.assigned_diet_calories ?? undefined, protein: row.assigned_diet_protein ?? undefined, carbs: row.assigned_diet_carbs ?? undefined, fats: row.assigned_diet_fats ?? undefined, description: row.assigned_diet_desc ?? undefined, meals: toMeals(row.assigned_diet_plan_json) }
      : undefined;
    const assignedWorkout: TrainerWorkoutSnapshotWire | undefined = row.assigned_workout_id && row.assigned_workout_title
      ? { id: row.assigned_workout_id, name: row.assigned_workout_title, level: row.assigned_workout_level ?? undefined, duration: row.assigned_workout_duration ?? undefined, focus: row.assigned_workout_goal ?? undefined, days: row.assigned_workout_days ?? undefined, workoutExercises: toExercises(row.assigned_workout_plan_json) }
      : undefined;
    return {
      id: row.id, name: row.full_name, email: row.email ?? '', phone: row.phone, gender: row.gender ?? 'OTHER',
      ...(row.address ? { address: row.address } : {}), branch: row.branch_name ?? '', planId: row.plan_id ?? '',
      ...(row.plan_id && row.plan_name ? { plan: { id: row.plan_id, name: row.plan_name, tier: row.plan_tier ?? 'BRONZE' } } : {}),
      billingCycle: deriveBillingCycle(row.duration_days), status: row.status,
      joinDate: row.joined_date ?? toIsoUtc(row.created_at).slice(0, 10), expiryDate: row.expiry_date ?? '',
      ...(row.photo_url ? { photo: row.photo_url } : {}), createdAt: toIsoUtc(row.created_at),
      ...(row.pt_trainer_staff_id ? { assignedTrainerId: row.pt_trainer_staff_id } : {}),
      ...(row.pt_trainer_name ? { assignedTrainerName: row.pt_trainer_name } : {}),
      isPT: Boolean(row.pt_trainer_staff_id),
      ...(row.pt_package_name ? { ptPackage: { packageName: row.pt_package_name, totalSessions: row.pt_total_sessions ?? 0, completedSessions: row.pt_completed_sessions ?? 0, remainingSessions: row.pt_remaining_sessions ?? 0, ...(row.pt_start_date ? { startDate: row.pt_start_date } : {}), ...(row.pt_end_date ? { expiryDate: row.pt_end_date } : {}) } } : {}),
      ...(row.assigned_diet_id ? { assignedDietId: row.assigned_diet_id } : {}), ...(assignedDiet ? { assignedDiet } : {}),
      ...(row.assigned_workout_id ? { assignedWorkoutId: row.assigned_workout_id } : {}), ...(assignedWorkout ? { assignedWorkout } : {}),
      ...(notes ? { trainerNotes: notes.map((n) => ({ id: n.id, text: n.note_text, date: toIsoUtc(n.created_at) })) } : {}),
      ...(emergencyParts.length > 0 ? { emergencyContact: emergencyParts.join(' - ') } : {}),
      ...(row.blood_group ? { bloodGroup: row.blood_group } : {}), ...(row.medical_history ? { medicalHistory: [row.medical_history] } : {}),
      membershipNumber: row.member_code, isBlacklisted: Boolean(row.is_blacklisted),
      ...(row.blacklist_reason ? { blacklistReason: row.blacklist_reason } : {}),
    };
  },

  /** Maps diet_plans row to FE diet plan list item. */
  toDietPlanWire(row: RawDietPlanRow): TrainerDietSnapshotWire & { id: string } {
    return { id: row.id, name: row.title, goal: row.goal, calories: row.calories_target ?? undefined, protein: row.protein_g ?? undefined, carbs: row.carbs_g ?? undefined, fats: row.fats_g ?? undefined, description: row.description ?? undefined, meals: toMeals(row.plan_json) };
  },

  /** Maps workout_plans row to FE workout plan list item. */
  toWorkoutPlanWire(row: RawWorkoutPlanRow): TrainerWorkoutSnapshotWire & { id: string } {
    return { id: row.id, name: row.title, level: row.level, duration: row.duration, focus: row.goal ?? undefined, days: row.days_count, workoutExercises: toExercises(row.plan_json) };
  },

  /** Builds full current-month day-by-day attendance array (1..daysInMonth). */
  toAttendanceDays(rows: RawMemberAttendanceRow[], now: Date): TrainerMemberAttendanceDayWire[] {
    const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
    const todayDay = now.getUTCDate();
    const statusByDay = new Map<number, string>();
    for (const row of rows) {
      const dayNum = Number.parseInt(row.attendance_date.slice(8, 10), 10);
      if (Number.isFinite(dayNum)) statusByDay.set(dayNum, mapAttendanceStatusCode(row.status));
    }
    return Array.from({ length: daysInMonth }, (_, idx) => {
      const day = idx + 1;
      return { day, status: statusByDay.get(day) ?? (day > todayDay ? 'UPCOMING' : 'UNRECORDED') };
    });
  },

  /** Maps member_progress_logs row into FE progress entry (never exposes encrypted medical notes). */
  toProgressWire(row: RawMemberProgressRow): TrainerMemberProgressEntryWire {
    const m = row.measurements_json ?? {};
    return {
      id: row.id, memberId: row.member_id, date: row.recorded_date, weightKg: gramsToKg(row.weight_grams),
      heightCm: toOptionalNum(m['heightCm']), bmi: toOptionalNum(m['bmi']), bodyFatPercent: bpsToPercent(row.body_fat_bps),
      muscleMassKg: toOptionalNum(m['muscleMassKg']), chestCm: toOptionalNum(m['chestCm']), waistCm: toOptionalNum(m['waistCm']),
    };
  },
};
