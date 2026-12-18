import { z } from "zod";

export const TrainerProfileFormSchema = z.object({
  name: z.string().trim().min(1, "ERR_FULL_NAME_REQUIRED"),
  phone: z.string().trim().max(30, "ERR_PHONE_TOO_LONG"),
  specialization: z.array(z.string().trim()).max(10, "ERR_SPECIALIZATIONS_LIMIT"),
  bio: z.string().trim().max(500, "ERR_BIO_TOO_LONG").optional(),
  experienceYears: z.number().min(0, "ERR_EXPERIENCE_RANGE").max(50, "ERR_EXPERIENCE_RANGE").optional(),
  bankName: z.string().trim().max(100, "ERR_BANK_NAME_TOO_LONG").optional(),
  accountNumber: z.string().trim().max(30, "ERR_ACCOUNT_NUMBER_TOO_LONG").optional(),
  ifscCode: z.string().trim().max(20, "ERR_IFSC_TOO_LONG").optional(),
  accountHolderName: z.string().trim().max(100, "ERR_ACCOUNT_HOLDER_TOO_LONG").optional(),
  upiId: z.string().trim().max(100, "ERR_UPI_TOO_LONG").optional(),
});
