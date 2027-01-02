// DATA FLOW: Confirmed POS intent → mutation hook → ManagerStoreProductsApi → authoritative response → scoped invalidation.
'use client';
import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.api';
import { ManagerStoreProductsQueryKeys } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.query_keys';
import { MANAGER_STORE_PRODUCTS_STATUS_VALUES } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products.constants';
import type { OrderItem } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/types/manager_sales_billing_store_point_of_sale.types';
import { ManagerStorePointOfSaleDomainError } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStorePointOfSaleDomainError';
import { showManagerStorePointOfSaleErrorToast } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStorePointOfSaleErrorToast';
import { createManagerStorePointOfSaleIdempotencyKey } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStorePointOfSaleIdempotency';

/**
 * @description Owns Store POS order creation with retry-safe CSPRNG UUIDv4 idempotency and scoped cache invalidation.
 * @edge-case Reuses one idempotency key for a confirmed intent until authoritative success or abandonment.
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
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  const idempotencyKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const place = useMutation({
    mutationFn: async (extras?: { couponCode?: string; taxRateBps?: number }) => {
      const orderPayload = {
        items: orderItems.map((item) => ({ productId: item.productId, qty: item.qty, price: item.price })),
        method: orderMethod,
        notes: sendViaWhatsapp && customerPhone ? `WhatsApp: ${customerPhone}` : undefined,
        customerName: customerPhone || t('TEXT_WALK_IN'),
        total: orderTotal,
        status: MANAGER_STORE_PRODUCTS_STATUS_VALUES.PAID,
        ...(extras?.couponCode ? { couponCode: extras.couponCode } : {}),
        ...(typeof extras?.taxRateBps === 'number' && extras.taxRateBps > 0 ? { taxRateBps: extras.taxRateBps } : {}),
      };
      const fingerprint = JSON.stringify({
        items: orderPayload.items,
        method: orderPayload.method,
        notes: orderPayload.notes,
        customerName: orderPayload.customerName,
        couponCode: extras?.couponCode ?? null,
        taxRateBps: extras?.taxRateBps ?? 0,
      });
      if (idempotencyKeyRef.current?.fingerprint !== fingerprint) {
        idempotencyKeyRef.current = { fingerprint, key: createManagerStorePointOfSaleIdempotencyKey() };
      }
      const response = await ManagerStoreProductsApi.createOrder(orderPayload, idempotencyKeyRef.current.key);
      if (!response.success) {
        throw new ManagerStorePointOfSaleDomainError(response.message || t('TEXT_GENERIC_ERROR'), {
          statusCode: response.statusCode,
          errorCode: response.errorCode,
        });
      }
      return response;
    },
    onSuccess: async (response) => {
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.scopedAll(scope) });
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.summary(scope) });
      idempotencyKeyRef.current = null;
      await onSuccess(response);
    },
    onError: (error: unknown) =>
      showManagerStorePointOfSaleErrorToast(error, 'manager-store-order-error', t('TEXT_GENERIC_ERROR')),
  });
  return {
    placeOrder: (extras?: { couponCode?: string; taxRateBps?: number }) => place.mutateAsync(extras),
    isPlacingOrder: place.isPending,
    resetIdempotency: () => {
      idempotencyKeyRef.current = null;
    },
  };
}
