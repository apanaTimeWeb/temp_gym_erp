// DATA FLOW: Confirmed POS intent → mutation hook → ManagerStoreProductsApi → authoritative response → query invalidation.
'use client';
import { useRef } from 'react';
import { useTranslations } from 'next-intl';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';

import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.api';
import { ManagerStoreProductsQueryKeys } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.query_keys';
import { STORE_COMPLETED_ORDER_STATUS } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products_shared.constants';
import type { OrderItem } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/types/manager_sales_billing_store_point_of_sale.types';

/**
 * @description Owns Store POS order creation and retry-safe idempotency lifecycle.
 * @dependencies Uses ManagerStoreProductsApi, ManagerStoreProductsQueryKeys, ManagerInfrastructureDomainError, ManagerInfrastructureIdempotency, and ManagerInfrastructureShowErrorToast.
 * @edge-case Reuses one idempotency key for a confirmed intent until success or abandonment.
 */
export function useManagerStoreProductsOrderMutations(
  orderItems: OrderItem[],
  orderMethod: string,
  customerPhone: string,
  sendViaWhatsapp: boolean,
  orderTotal: number,
  onSuccess: (response: Awaited<ReturnType<typeof ManagerStoreProductsApi.createOrder>>) => Promise<void> | void,
) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const queryClient = useQueryClient();
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const idempotencyKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const place = useMutation({
    mutationFn: async () => {
      const orderPayload = {
        items: orderItems.map((item) => ({ productId: item.productId, qty: item.qty, price: item.price })),
        method: orderMethod,
        notes: sendViaWhatsapp && customerPhone ? `WhatsApp: ${customerPhone}` : undefined,
        customerName: customerPhone || t('TEXT_WALK_IN'),
        total: orderTotal,
        status: STORE_COMPLETED_ORDER_STATUS,
      };
      const fingerprint = JSON.stringify({
        items: orderPayload.items,
        method: orderPayload.method,
        notes: orderPayload.notes,
        customerName: orderPayload.customerName,
      });
      if (idempotencyKeyRef.current?.fingerprint !== fingerprint) {
        idempotencyKeyRef.current = { fingerprint, key: ManagerInfrastructureIdempotency() };
      }
      const response = await ManagerStoreProductsApi.createOrder(orderPayload, idempotencyKeyRef.current.key);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response;
    },
    onSuccess: async (response) => {
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.scopedAll(scope) });
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.summary(scope) });
      idempotencyKeyRef.current = null;
      await onSuccess(response);
    },
    onError: (error: unknown) => ManagerInfrastructureShowErrorToast(error, 'manager-store-order-error'),
  });
  return {
    placeOrder: () => place.mutateAsync(),
    isPlacingOrder: place.isPending,
    resetIdempotency: () => { idempotencyKeyRef.current = null; },
  };
}
