// RESPONSIBILITY: TypeScript contracts for raw DB rows, snapshots, and FE populated member wire DTOs.
// FLOW: Repositories -> Raw rows -> Mapper -> Wire DTOs / PaginationMeta.

import type { ManagerMemberFeStatus } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export type DbMemberStatus = 'ACTIVE' | 'FROZEN' | 'EXPIRED' | 'INACTIVE' | 'BLACKLISTED';
export type DbPaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER' | 'CHEQUE' | 'ONLINE_GATEWAY';

export interface RawMemberRow {
  id: string;
  member_code: string;
  full_name: string;
  email: string | null;
  phone: string;
  gender: string | null;
  date_of_birth: string | Date | null;
  address: string | null;
  blood_group: string | null;
  medical_history: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  photo_url: string | null;
  referral_source: string | null;
  cached_paid_minor: number | string;
  cached_due_minor: number | string;
  status: DbMemberStatus;
  joined_date: string | Date | null;
  branch_name: string | null;
  plan_id: string | null;
  sub_start_date: string | Date | null;
  sub_end_date: string | Date | null;
  freeze_until: string | Date | null;
  created_at: Date | string;
  assigned_diet_id: string | null;
  assigned_workout_id: string | null;
}

export interface RawPlanRow {
  id: string;
  name: string;
  duration_days: number;
  currency?: string | null;
  price_1_month_minor: number | string;
  price_3_month_minor: number | string;
  price_6_month_minor: number | string;
  price_12_month_minor: number | string;
  price_custom_minor: number | string | null;
  price_minor: number | string;
  joining_fee_minor: number | string;
  tax_rate_bps: number | string;
  pt_sessions_included: number | string;
  freeze_allowed: boolean;
}

export interface RawPaymentRow {
  id: string;
  amount_minor: number | string;
  paid_at: Date | string | null;
  created_at: Date | string;
  method: DbPaymentMethod;
  status: string;
  invoice_number: string | null;
}

export interface RawAttendanceRow {
  id: string;
  attendance_date: string | Date;
  check_in_at: Date | string | null;
  subject_type: 'MEMBER' | 'STAFF';
}

export interface RawDietPlanRow {
  id: string;
  title: string;
  description: string | null;
  goal: string;
  calories_target: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fats_g: number | null;
  plan_json: Record<string, unknown> | null;
}

export interface RawWorkoutPlanRow {
  id: string;
  title: string;
  goal: string | null;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  days_count: number;
  duration: string;
  plan_json: Record<string, unknown> | null;
}

export interface PlanSnapshotWire {
  id: string;
  name: string;
  price1Month: number;
  price3Month: number;
  price6Month: number;
  price12Month: number;
  priceCustom?: number;
  joiningFee?: number;
  taxRate?: number;
  ptSessionsIncluded?: number;
  freezeAllowed?: boolean;
}

export interface PaymentSnapshotWire {
  id: string;
  amount: number;
  paidAt: string;
  method: string;
  status: 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED';
  invoiceNumber: string;
}

export interface AttendanceSnapshotWire {
  id: string;
  date: string;
  checkIn: string;
  type: 'MEMBER' | 'STAFF';
}

export interface DietPlanSnapshotWire {
  id: string;
  name: string;
  description: string;
  type: 'WEIGHT_LOSS' | 'MUSCLE_GAIN' | 'MAINTENANCE' | 'KETO' | 'VEGAN' | 'OTHER';
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  meals: Array<{ name: string; time: string; calories: number; foods: string[] }>;
}

export interface WorkoutSnapshotWire {
  id: string;
  name: string;
  description: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  daysPerWeek: number;
  goal: string;
  days: Array<{ day: number | string; focus: string; exercises: Array<{ name: string; sets: number; reps: number; notes?: string }> }>;
}

export interface MemberWireData {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: string;
  address?: string;
  branch: string;
  planId: string;
  plan?: PlanSnapshotWire;
  billingCycle: string;
  status: ManagerMemberFeStatus;
  joinDate: string;
  expiryDate: string;
  paidAmount: number;
  pendingAmount: number;
  photo?: string;
  createdAt: string;
  dateOfBirth?: string;
  acquisitionSource?: string;
  assignedDietId?: string;
  assignedWorkoutId?: string;
  medicalHistory?: string;
  freezeUntil?: string;
  emergencyContact?: { name: string; phone: string };
  bloodGroup?: string;
  membershipNumber?: string;
  isBlacklisted?: boolean;
  recentPayments?: PaymentSnapshotWire[];
  dietPlan?: DietPlanSnapshotWire;
  workoutPlan?: WorkoutSnapshotWire;
}

export interface MemberStatsWireData {
  total: number;
  active: number;
  pending: number;
  expired: number;
  blacklisted: number;
}

export interface MemberCommandResult<T> {
  replayed: boolean;
  statusCode: number;
  body: { success: true; message: string; data: T; requestId: string };
}

export interface MemberListQueryResult {
  data: { members: MemberWireData[]; total: number; page: number; limit: number };
  meta: PaginationMeta;
}

export interface MemberFilterCriteria {
  gymId: string;
  branchId: string;
  search?: string;
  status?: ManagerMemberFeStatus;
  gender?: string;
  planId?: string;
  expiryFrom?: string;
  expiryTo?: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  page: number;
  limit: number;
}
