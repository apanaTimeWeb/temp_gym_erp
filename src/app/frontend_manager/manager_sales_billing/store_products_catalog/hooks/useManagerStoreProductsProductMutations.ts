// DATA FLOW: Feature input → module-owned mutation hook → ManagerStoreProductsApi → authoritative response → TanStack Query invalidation/UI reconciliation.
'use client';
import { useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import type { ManagerToastType } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/ManagerStoreProductsCatalogLocalToastTypes';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalShowErrorToast';
import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalToMinorUnits';

import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/api/manager_sales_billing_store_products_catalog.api';
import { ManagerStoreProductsQueryKeys } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/api/manager_sales_billing_store_products_catalog.query_keys';
import type { ProductFormValues } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/manager_store_products_product_form.types';
import type { Product, StoreSummary } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/manager_sales_billing_store_products_catalog.types';

/**
 * @description Owns Store product create/update/delete mutations and server-state invalidation.
 * @dependencies Uses ManagerStoreProductsApi, ManagerStoreProductsQueryKeys, ManagerInfrastructureDomainError, ManagerInfrastructureIdempotency, ManagerInfrastructureToManagerMinorUnits, and ManagerInfrastructureShowErrorToast.
 * @edge-case Reuses a caller-provided idempotency key for the current mutation intent, throws ManagerInfrastructureDomainError on failed API responses, and never stores server loading state in Zustand.
 */
export function useManagerStoreProductsProductMutations(
  setProducts: (updater: Product[] | ((previous: Product[]) => Product[])) => void,
  setSummary: (updater: StoreSummary | null | ((previous: StoreSummary | null) => StoreSummary | null)) => void,
  showToast: (message: string, type: ManagerToastType) => void,
  editProductId: string | null,
) {
  const queryClient = useQueryClient();
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const saveKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const deleteKeyByIdRef = useRef(new Map<string, string>());
  const save = useMutation({
    mutationFn: async (data: Partial<ProductFormValues> & { idempotencyKey: string }) => {
      const payload: Partial<Product> = {
        ...data,
        price: data.price === undefined ? undefined : ManagerInfrastructureToManagerMinorUnits(data.price),
        stock: data.stock,
      };
      const response = editProductId
        ? await ManagerStoreProductsApi.updateProduct(editProductId, payload, data.idempotencyKey)
        : await ManagerStoreProductsApi.createProduct(payload, data.idempotencyKey);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || 'Unable to save product');
      return response;
    },
    onSuccess: (response) => {
      if (editProductId) {
        const updated = response.data || {};
        setProducts((prev) => prev.map((product) => String(product.id) === String(editProductId) ? { ...product, ...updated } : product));
      } else if (response.data) {
        setProducts((prev) => [response.data as Product, ...prev]);
        setSummary((prev) => prev ? { ...prev, totalProducts: prev.totalProducts + 1 } : prev);
      }
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.scopedAll(scope) });
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.summary(scope) });
      saveKeyRef.current = null;
      showToast(response.message, 'success');
    },
    onError: (error: unknown) => ManagerInfrastructureShowErrorToast(error, 'manager-store-save-product-error'),
  });
  const remove = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerStoreProductsApi.deleteProduct(id, idempotencyKey);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || 'Unable to delete product');
      return response;
    },
    onSuccess: (response, variables) => {
      setProducts((prev) => prev.filter((product) => String(product.id) !== String(variables.id)));
      setSummary((prev) => prev ? { ...prev, totalProducts: Math.max(0, prev.totalProducts - 1) } : prev);
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.scopedAll(scope) });
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.summary(scope) });
      deleteKeyByIdRef.current.delete(variables.id);
      showToast(response.message, 'success');
    },
    onError: (error: unknown, variables) => ManagerInfrastructureShowErrorToast(error, `manager-store-delete-product-error-${variables.id}`),
  });
  return {
    saveProduct: (data: Partial<ProductFormValues>) => {
      const fingerprint = JSON.stringify({ editProductId, data });
      if (saveKeyRef.current?.fingerprint !== fingerprint) {
        saveKeyRef.current = { fingerprint, key: ManagerInfrastructureIdempotency() };
      }
      return save.mutateAsync({ ...data, idempotencyKey: saveKeyRef.current.key });
    },
    deleteProduct: (id: string) => { const idempotencyKey = deleteKeyByIdRef.current.get(id) ?? ManagerInfrastructureIdempotency(); deleteKeyByIdRef.current.set(id, idempotencyKey); return remove.mutateAsync({ id, idempotencyKey }); },
    isSaving: save.isPending || remove.isPending,
  };
}
