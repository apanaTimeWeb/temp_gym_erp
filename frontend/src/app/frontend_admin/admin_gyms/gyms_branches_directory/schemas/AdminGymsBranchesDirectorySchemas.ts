// RESPONSIBILITY: Defines runtime validation schemas for branches_directory read responses and write forms (Rules 15B, 16, 46, 67).
// DATA FLOW: API/form boundary → Zod schema → validated typed data or field-level errors → owning hook/view.

import { z } from 'zod';

const BRANCH_CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]*$/;
const TIME_24H_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const CURRENCY_REGEX = /^[A-Z]{3}$/;

export const branchExpenseItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  amount: z.number().int(),
  currency: z.string().length(3).optional(),
  category: z.string(),
  date: z.string(),
});

export const branchRevenueItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  amount: z.number().int(),
  currency: z.string().length(3).optional(),
  method: z.string(),
  date: z.string(),
});

export const branchStaffMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  shift: z.string(),
  status: z.preprocess((v) => {
    if (typeof v !== 'string') return v;
    const upper = v.toUpperCase();
    if (upper === 'ON_LEAVE' || upper === 'ON-LEAVE') return 'on-leave';
    if (upper === 'INACTIVE') return 'inactive';
    return 'active';
  }, z.union([z.literal('active'), z.literal('on-leave'), z.literal('inactive')])),
});

export const branchStudentSchema = z.object({
  id: z.string(),
  name: z.string(),
  plan: z.string(),
  status: z.preprocess((v) => {
    if (typeof v !== 'string') return v;
    const upper = v.toUpperCase();
    if (upper === 'ACTIVE') return 'active';
    if (upper === 'FROZEN') return 'frozen';
    if (upper === 'INACTIVE') return 'inactive';
    return 'expired';
  }, z.union([z.literal('active'), z.literal('frozen'), z.literal('expired'), z.literal('inactive')])),
  joinDate: z.string(),
});

export const branchSchema = z.object({
  id: z.string(),
  name: z.string(),
  branchCode: z.string().optional(),
  gstNumber: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  location: z.string(),
  timezone: z.string().optional(),
  isPrimary: z.boolean().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().optional(),
  openingTime: z.string().optional(),
  closingTime: z.string().optional(),
  maxCapacity: z.number().int().nonnegative().optional(),
  currentOccupancy: z.number().int().nonnegative().optional(),
  equipmentCount: z.number().int().nonnegative().optional(),
  status: z.preprocess(
    (v) => (typeof v === 'string' ? v.toLowerCase() : v),
    z.union([z.literal('active'), z.literal('inactive')]),
  ),
  currency: z.string().length(3).optional(),
  revenue: z.number().int(),
  expenses: z.number().int(),
  studentsCount: z.number().int().nonnegative(),
  staffCount: z.number().int().nonnegative(),
  expenseItems: z.array(branchExpenseItemSchema).optional(),
  revenueItems: z.array(branchRevenueItemSchema).optional(),
  staffList: z.array(branchStaffMemberSchema).optional(),
  studentList: z.array(branchStudentSchema).optional(),
});

export const branchFormSchema = z
  .object({
    name: z.string().trim().min(2, 'name_min').max(120, 'name_max'),
    code: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .refine((val) => val.length >= 2 && val.length <= 32, 'code_len')
      .refine((val) => BRANCH_CODE_REGEX.test(val), 'code_fmt'),
    gstNumber: z.string().trim().max(20, 'gst_max'),
    phone: z.string().trim().max(20, 'phone_max'),
    email: z
      .string()
      .trim()
      .max(254, 'email_max')
      .refine((val) => !val || z.email().safeParse(val).success, 'email_fmt'),
    address: z.string().trim().max(300, 'address_max'),
    city: z.string().trim().max(120, 'city_max'),
    state: z.string().trim().max(120, 'state_max'),
    openingTime: z
      .string()
      .trim()
      .refine((val) => !val || TIME_24H_REGEX.test(val), 'time_fmt'),
    closingTime: z
      .string()
      .trim()
      .refine((val) => !val || TIME_24H_REGEX.test(val), 'time_fmt'),
    maxCapacity: z
      .string()
      .trim()
      .refine((val) => {
        if (!val) return true;
        const num = Number(val);
        return Number.isInteger(num) && num >= 0 && num <= 100000;
      }, 'capacity_range'),
    timezone: z.string().trim().min(1, 'timezone_req').max(64, 'timezone_max'),
    currency: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .refine((val) => CURRENCY_REGEX.test(val), 'currency_fmt'),
    isPrimary: z.boolean(),
  })
  .refine(
    (vals) => !vals.openingTime || !vals.closingTime || vals.openingTime !== vals.closingTime,
    { message: 'time_equal', path: ['closingTime'] },
  );

export type BranchFormValues = z.infer<typeof branchFormSchema>;

export const branchStatusFormSchema = z.object({
  reason: z.string().trim().max(300, 'reason_max'),
});

export type BranchStatusFormValues = z.infer<typeof branchStatusFormSchema>;
