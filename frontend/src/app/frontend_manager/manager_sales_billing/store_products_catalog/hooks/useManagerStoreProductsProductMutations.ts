// DATA FLOW: Feature input → module-owned mutation hook → ManagerStoreProductsApi → authoritative response → scoped cache invalidation.
'use client';
import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/api/manager_sales_billing_store_products_catalog.api';
import { ManagerStoreProductsQueryKeys } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/api/manager_sales_billing_store_products_catalog.query_keys';
import type { ManagerToastType } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/ManagerStoreProductsCatalogLocalToastTypes';
import type { Product, StoreSummary } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/manager_sales_billing_store_products_catalog.types';
import type { ProductFormValues } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/manager_store_products_product_form.types';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalShowErrorToast';
import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalToMinorUnits';

/**
 * @description Owns Store product create/update/delete mutations with tenant/branch/user-scoped invalidation and idempotency reuse.
 * @edge-case Never applies optimistic updates for catalog mutations; reconciles only from authoritative server responses.
 */
export function useManagerStoreProductsProductMutations(
  setProducts: (updater: Product[] | ((previous: Product[]) => Product[])) => void,
  setSummary: (updater: StoreSummary | null | ((previous: StoreSummary | null) => StoreSummary | null)) => void,
  showToast: (message: string, type: ManagerToastType) => void,
  editProductId: string | null,
) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  const saveKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const deleteKeyByIdRef = useRef(new Map<string, string>());

  const save = useMutation({
    mutationFn: async ({ idempotencyKey, ...formFields }: Partial<ProductFormValues> & { idempotencyKey: string }) => {
      const payload: Partial<Product> = {
        ...formFields,
        price: formFields.price === undefined ? undefined : ManagerInfrastructureToManagerMinorUnits(formFields.price),
        stock: formFields.stock,
      };
      const response = editProductId
        ? await ManagerStoreProductsApi.updateProduct(editProductId, payload, idempotencyKey)
        : await ManagerStoreProductsApi.createProduct(payload, idempotencyKey);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response;
    },
    onSuccess: (response) => {
      if (editProductId) {
        const updated = response.data || {};
        setProducts((prev) => prev.map((product) => (String(product.id) === String(editProductId) ? { ...product, ...updated } : product)));
      } else if (response.data) {
        setProducts((prev) => [response.data as Product, ...prev]);
        setSummary((prev) => (prev ? { ...prev, totalProducts: prev.totalProducts + 1 } : prev));
      }
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.scopedAll(scope) });
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.summary(scope) });
      saveKeyRef.current = null;
      showToast(response.message, 'success');
    },
    onError: (error: unknown) => ManagerInfrastructureShowErrorToast(error, 'manager-store-save-product-error', t('TEXT_GENERIC_ERROR')),
  });

  const remove = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerStoreProductsApi.deleteProduct(id, idempotencyKey);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response;
    },
    onSuccess: (response, variables) => {
      setProducts((prev) => prev.filter((product) => String(product.id) !== String(variables.id)));
      setSummary((prev) => (prev ? { ...prev, totalProducts: Math.max(0, prev.totalProducts - 1) } : prev));
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.scopedAll(scope) });
      queryClient.invalidateQueries({ queryKey: ManagerStoreProductsQueryKeys.summary(scope) });
      deleteKeyByIdRef.current.delete(variables.id);
      showToast(response.message, 'success');
    },
    onError: (error: unknown, variables) => ManagerInfrastructureShowErrorToast(error, `manager-store-delete-product-error-${variables.id}`, t('TEXT_GENERIC_ERROR')),
  });

  return {
    saveProduct: (data: Partial<ProductFormValues>) => {
      const fingerprint = JSON.stringify({ editProductId, data });
      if (saveKeyRef.current?.fingerprint !== fingerprint) {
        saveKeyRef.current = { fingerprint, key: ManagerInfrastructureIdempotency() };
      }
      return save.mutateAsync({ ...data, idempotencyKey: saveKeyRef.current.key });
    },
    deleteProduct: (id: string) => {
      const idempotencyKey = deleteKeyByIdRef.current.get(id) ?? ManagerInfrastructureIdempotency();
      deleteKeyByIdRef.current.set(id, idempotencyKey);
      return remove.mutateAsync({ id, idempotencyKey });
    },
    isSaving: save.isPending || remove.isPending,
  };
}
