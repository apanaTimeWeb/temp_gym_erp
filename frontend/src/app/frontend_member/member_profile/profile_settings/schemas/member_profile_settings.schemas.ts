// RESPONSIBILITY: Zod v4 schemas mirroring BE Unit 2 UpdateMemberSelfProfileDto bounds & profile response.
import { z } from 'zod';

export const memberProfileFormSchema = z.object({
  phone: z.string().trim().min(7, 'VALIDATION.PHONE_MIN').max(20, 'VALIDATION.PHONE_MAX'),
  address: z.string().trim().max(300, 'VALIDATION.ADDRESS_MAX'),
  bloodGroup: z
    .string()
    .trim()
    .regex(/^(?:|(A|B|AB|O)[+-])$/, 'VALIDATION.BLOOD_GROUP'),
  emergencyContactName: z.string().trim().max(120, 'VALIDATION.EMERGENCY_NAME_MAX'),
  emergencyContactPhone: z.string().trim().max(20, 'VALIDATION.EMERGENCY_PHONE_MAX'),
});

export const memberProfileResponseSchema = z.object({
  id: z.string(),
  memberCode: z.string(),
  fullName: z.string(),
  email: z.string().nullable(),
  phone: z.string(),
  status: z.string(),
  joinedDate: z.string().nullable(),
  branchName: z.string().nullable(),
  address: z.string().nullable(),
  bloodGroup: z.string().nullable(),
  emergencyContactName: z.string().nullable(),
  emergencyContactPhone: z.string().nullable(),
  photoUrl: z.string().nullable(),
});

export type MemberProfileFormValues = z.infer<typeof memberProfileFormSchema>;
