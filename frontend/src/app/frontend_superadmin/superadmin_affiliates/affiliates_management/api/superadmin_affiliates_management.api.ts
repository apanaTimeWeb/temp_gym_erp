import { superadminAffiliatesManagementApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management_api_fetch.api';
import { SUPERADMIN_AFFILIATES_MANAGEMENT_API } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/config/superadmin_affiliates_management.url_config';
import {
  SuperadminAffiliatesDeleteDataSchema,
  SuperadminAffiliatesListDataSchema,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/schemas/superadmin_affiliates_management_api.schemas';
import { AffiliateRecordSchema } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/schemas/superadmin_affiliates_management_types.schemas';

import type {
  Affiliate,
  AffiliateFormData,
  AffiliateStatus,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management.types';

/**
 * @description Owns all live HTTP endpoints for the Superadmin Affiliates Management sub-module.
 * @dependencies Uses superadminAffiliatesManagementApiFetch, centralized URL config, and Zod boundary schemas.
 * @edge-case All mutations accept and transmit an explicit UUIDv4 Idempotency-Key header.
 */
export const affiliatesApi = {
  fetchAffiliates: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return apiFetch<Affiliate[]>(`${SUPERADMIN_AFFILIATES_MANAGEMENT_API.LIST}${query}`, {
      method: 'GET',
      dataSchema: SuperadminAffiliatesListDataSchema,
    });
  },
  createAffiliate: (body: AffiliateFormData, idempotencyKey: string) =>
    apiFetch<Affiliate>(SUPERADMIN_AFFILIATES_MANAGEMENT_API.CREATE, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(body),
      dataSchema: AffiliateRecordSchema,
    }),
  updateAffiliate: (id: string, body: Partial<AffiliateFormData>, idempotencyKey: string) =>
    apiFetch<Affiliate>(SUPERADMIN_AFFILIATES_MANAGEMENT_API.DETAIL(id), {
      method: 'PATCH',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(body),
      dataSchema: AffiliateRecordSchema,
    }),
  updateAffiliateStatus: (id: string, status: AffiliateStatus, idempotencyKey: string) =>
    apiFetch<Affiliate>(SUPERADMIN_AFFILIATES_MANAGEMENT_API.STATUS(id), {
      method: 'PATCH',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ status }),
      dataSchema: AffiliateRecordSchema,
    }),
  deleteAffiliate: (id: string, idempotencyKey: string) =>
    apiFetch<void>(SUPERADMIN_AFFILIATES_MANAGEMENT_API.DELETE(id), {
      method: 'DELETE',
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: SuperadminAffiliatesDeleteDataSchema,
    }),
  payAffiliateCommission: (id: string, idempotencyKey: string) =>
    apiFetch<Affiliate>(SUPERADMIN_AFFILIATES_MANAGEMENT_API.PAY_COMMISSION(id), {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: AffiliateRecordSchema,
    }),
};
