// RESPONSIBILITY: Defines cancellations report domain types inferred from runtime Zod schemas.
import type { infer as ZodInfer } from 'zod';

import { CancellationsRecordSchema } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/schemas/superadmin_analytics_reports_cancellations_contract.schemas';

export type CancellationsRecord = ZodInfer<typeof CancellationsRecordSchema>;
export type CancellationsPlanFilter = 'ALL' | 'ENTERPRISE' | 'PRO' | 'STARTER' | 'BASIC';
