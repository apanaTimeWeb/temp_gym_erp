// RESPONSIBILITY: Owns Zod runtime validation schemas for the Admin Members module.
// DATA FLOW: API/form boundary → Zod schema → validated typed data or field-level errors → owning hook/view (admin_members/members_directory/schemas/AdminMembersDirectorySchemas.ts)

import { z } from 'zod';

export const memberSearchSchema = z.object({
  search: z.string().optional(),
});

export const memberStatusSchema = z.preprocess((v) => {
  if (typeof v !== 'string') return v;
  const u = v.toUpperCase();
  if (u === 'ACTIVE' || u === 'EXPIRED' || u === 'PENDING' || u === 'FROZEN') return u.toLowerCase();
  if (u === 'INACTIVE' || u === 'BLACKLISTED') return 'expired';
  return v;
}, z.enum(['active', 'expired', 'pending', 'frozen']));
export const adminMemberGenderSchema = z.preprocess((v) => {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') return v;
  const trimmed = v.trim();
  if (!trimmed) return '';
  const u = trimmed.toUpperCase();
  if (u === 'MALE') return 'Male';
  if (u === 'FEMALE') return 'Female';
  if (u === 'OTHER') return 'Other';
  return v;
}, z.enum(['Male', 'Female', 'Other', '']));

export const adminMemberEmergencyContactSchema = z.object({
  name: z.string(),
  phone: z.string(),
});

export const adminMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  branchId: z.string(),
  branchName: z.string(),
  planName: z.string(),
  status: memberStatusSchema,
  joinDate: z.string(),
  expiryDate: z.string(),
  pendingAmount: z.number(),
  pendingAmountMinor: z.union([z.number().int().nonnegative(), z.string()]).optional(),
  currency: z.string().length(3).optional(),
  isBlacklisted: z.boolean().optional(),
  gender: adminMemberGenderSchema,
  referralSource: z.string().optional(),
  photo: z.string().optional(),
  lastCheckIn: z.string().optional(),
  totalVisits: z.number().optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  bloodGroup: z.string().optional(),
  aadhaar: z.string().optional(),
  assignedTrainerName: z.string().optional(),
  isPT: z.boolean().optional(),
  medicalHistory: z.string().optional(),
  emergencyContact: adminMemberEmergencyContactSchema.optional(),
});

const adminMembersBranchReferenceItemSchema = z.object({ id: z.string(), name: z.string() });

export const adminMembersBranchReferenceSchema = z
  .union([
    z.object({ items: z.array(adminMembersBranchReferenceItemSchema) }),
    z.array(adminMembersBranchReferenceItemSchema),
  ])
  .transform((value) => (Array.isArray(value) ? { items: value } : value));

export const adminMembersSummarySchema = z.object({
  totalMembers: z.number(),
  activeMembers: z.number(),
  expiredMembers: z.number(),
  pendingMembers: z.number(),
  expiringThisWeek: z.number(),
  expiringThisMonth: z.number(),
  totalOutstanding: z.number(),
  totalOutstandingMinor: z.union([z.number().int().nonnegative(), z.string()]).optional(),
  currency: z.string().length(3).optional(),
  hasMixedCurrencies: z.boolean().optional(),
  newThisMonth: z.number(),
});
