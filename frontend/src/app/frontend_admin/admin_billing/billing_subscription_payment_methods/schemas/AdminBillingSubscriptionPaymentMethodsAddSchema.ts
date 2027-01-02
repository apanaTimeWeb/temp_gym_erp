// RESPONSIBILITY: Zod validation schema for PCI-safe tokenized CARD, UPI, and NETBANKING payment method registration.
import { z } from 'zod';

export const addPaymentMethodFormSchema = z
  .object({
    methodType: z.enum(['CARD', 'UPI', 'NETBANKING']),
    brand: z.string().max(40).optional(),
    last4: z.string().optional(),
    expiryMonth: z.string().optional(),
    expiryYear: z.string().optional(),
    upiId: z.string().max(120).optional(),
    bankName: z.string().max(120).optional(),
    isDefault: z.boolean(),
  })
  .superRefine((vals, ctx) => {
    if (vals.methodType === 'CARD') {
      if (!vals.brand?.trim()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['brand'], message: 'brandRequired' });
      }
      if (!/^\d{4}$/.test(vals.last4?.trim() ?? '')) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['last4'], message: 'last4Invalid' });
      }
      if (vals.expiryMonth?.trim()) {
        const m = Number(vals.expiryMonth);
        if (!Number.isInteger(m) || m < 1 || m > 12) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['expiryMonth'], message: 'expiryMonthInvalid' });
        }
      }
      if (vals.expiryYear?.trim()) {
        const y = Number(vals.expiryYear);
        if (!Number.isInteger(y) || y < 2025 || y > 2060) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['expiryYear'], message: 'expiryYearInvalid' });
        }
      }
    } else if (vals.methodType === 'UPI') {
      if (!/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9]{2,32}$/.test(vals.upiId?.trim() ?? '')) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['upiId'], message: 'upiInvalid' });
      }
    } else if ((vals.bankName?.trim().length ?? 0) < 2) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['bankName'], message: 'bankRequired' });
    }
  });

export type AddPaymentMethodFormValues = z.infer<typeof addPaymentMethodFormSchema>;
