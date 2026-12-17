import { z } from 'zod';

import { superadminInvoicesManagementApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management_api_fetch.api';
import { SUPERADMIN_BILLING_INVOICES_MANAGEMENT_API } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/config/superadmin_billing_invoices_management.url_config';
import { SuperadminBillingInvoicesDownloadResponseSchema } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/schemas/superadmin_billing_invoices_management_api.schemas';
import { createSuperadminBillingInvoicesApiResponseSchema } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/schemas/superadmin_billing_invoices_management_api_response.schema';
import { SuperadminBillingInvoicesTenantSchema, SaaSInvoiceSchema } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/schemas/superadmin_billing_invoices_management_contract.schemas';

import type { CreateManualPaymentDto, SaaSInvoice, SuperadminBillingInvoicesTenant } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management.types';


/**
 * RESPONSIBILITY: Module-owned TypeScript module SuperadminBillingInvoicesApi owned by the superadmin_billing_invoices feature boundary.
 * INTENT: Keep this file’s presentation, logic, and state responsibility isolated from unrelated business modules.
 * STATE DEPENDENCIES: No React/client state primitive detected.
 * MODULE DEPENDENCIES: zod, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/schemas/superadmin_billing_invoices_management_api.schemas, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/schemas/superadmin_billing_invoices_management_api_response.schema, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/schemas/superadmin_billing_invoices_management_contract.schemas, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management_api_fetch.api, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/config/superadmin_billing_invoices_management.url_config, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management.types, @/lib/api
 * EDGE CASES: Preserve implemented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 * REPAIR CONSTRAINT: Cross-feature business dependencies require explicit documentation; do not move business logic into global UI infrastructure.
 */
// RESPONSIBILITY: Encapsulates functionality for superadmin_billing_invoices_api.ts

const InvoiceListSchema = z.array(SaaSInvoiceSchema);
const TenantListSchema = z.array(SuperadminBillingInvoicesTenantSchema);
const NullDataSchema = z.null();

export const invoicesApi = {
    fetchInvoices: (params?: Record<string, string>) => {
        const q = params ? '?' + new URLSearchParams(params).toString() : '';
        return apiFetch<SaaSInvoice[]>(`${SUPERADMIN_BILLING_INVOICES_MANAGEMENT_API.BASE}${q}`, {
            method: 'GET',
            dataSchema: InvoiceListSchema,
            responseSchema: createSuperadminBillingInvoicesApiResponseSchema(InvoiceListSchema),
        });
    },
    createManualPayment: (dto: CreateManualPaymentDto, idempotencyKey: string) => apiFetch<SaaSInvoice>(SUPERADMIN_BILLING_INVOICES_MANAGEMENT_API.MANUAL_PAYMENT, {
        method: 'POST',
        body: JSON.stringify(dto),
        headers: { 'Idempotency-Key': idempotencyKey },
        dataSchema: SaaSInvoiceSchema,
        responseSchema: createSuperadminBillingInvoicesApiResponseSchema(SaaSInvoiceSchema),
    }),
    fetchInvoiceDownloadUrl: (id: string) => apiFetch<{
        downloadUrl: string;
    }>(SUPERADMIN_BILLING_INVOICES_MANAGEMENT_API.DOWNLOAD(id), {
        method: 'GET',
        dataSchema: SuperadminBillingInvoicesDownloadResponseSchema,
        responseSchema: createSuperadminBillingInvoicesApiResponseSchema(SuperadminBillingInvoicesDownloadResponseSchema),
    }),
    exportInvoiceReport: (params?: Record<string, string>) => {
        const q = params ? '?' + new URLSearchParams(params).toString() : '';
        return apiFetch<{
            downloadUrl: string;
        }>(`${SUPERADMIN_BILLING_INVOICES_MANAGEMENT_API.EXPORT}${q}`, {
            method: 'GET',
            dataSchema: SuperadminBillingInvoicesDownloadResponseSchema,
            responseSchema: createSuperadminBillingInvoicesApiResponseSchema(SuperadminBillingInvoicesDownloadResponseSchema),
        });
    },
    resendInvoiceEmail: (id: string, idempotencyKey: string) => apiFetch<null>(SUPERADMIN_BILLING_INVOICES_MANAGEMENT_API.RESEND(id), {
        method: 'POST',
        dataSchema: NullDataSchema,
        responseSchema: createSuperadminBillingInvoicesApiResponseSchema(NullDataSchema),
        headers: { 'Idempotency-Key': idempotencyKey }
    }),
    fetchTenants: () => apiFetch<SuperadminBillingInvoicesTenant[]>(SUPERADMIN_BILLING_INVOICES_MANAGEMENT_API.TENANTS, {
        method: 'GET',
        dataSchema: TenantListSchema,
        responseSchema: createSuperadminBillingInvoicesApiResponseSchema(TenantListSchema),
    }),
};
