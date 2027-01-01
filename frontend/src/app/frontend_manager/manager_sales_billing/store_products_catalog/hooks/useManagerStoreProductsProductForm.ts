// DATA FLOW: Product modal form input → RHF + Zod validation → saveProduct mutation → authoritative API reconciliation.
'use client';
import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldErrors } from 'react-hook-form';

import { EMPTY_PRODUCT_FORM } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/constants/manager_store_products_form_defaults.constants';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProductsCatalogLocalUnsavedChangesGuard';
import { useManagerStoreProductsLogic } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProductsLogic';
import { managerStoreProductFormSchema } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/schemas/manager_store_products_product_form.schemas';
import type { ProductFormInput, ProductFormValues } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/manager_store_products_product_form.types';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalFromMinorUnits';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalGetErrorMessage';

const FIELD_FOCUS_ORDER: ReadonlyArray<keyof ProductFormValues> = [
  'name',
  'unit',
  'price',
  'stock',
  'description',
  'category',
];

function focusFirstInvalidField(errors: FieldErrors<ProductFormInput>): void {
  const firstKey = FIELD_FOCUS_ORDER.find((key) => Boolean(errors[key]));
  if (!firstKey || typeof document === 'undefined') return;
  const element = document.getElementById(`manager-store-product-${String(firstKey)}`);
  if (element instanceof HTMLElement) {
    element.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    element.focus();
  }
}

/**
 * @description Coordinates the Store product create/edit form lifecycle with unsaved-changes guard and invalid-field focus.
 */
export function useManagerStoreProductsProductForm() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const { showProductModal, setShowProductModal, editProductId, editProductData, saving, saveProduct } = useManagerStoreProductsLogic();
  const form = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(managerStoreProductFormSchema),
    defaultValues: editProductData ?? EMPTY_PRODUCT_FORM,
  });

  // EFFECT: Syncs RHF fields cleanly when opening/switching between add and edit product modes.
  useEffect(() => {
    if (!showProductModal) return;
    const values = editProductData
      ? { ...editProductData, price: ManagerInfrastructureFromManagerMinorUnits(editProductData.price) }
      : EMPTY_PRODUCT_FORM;
    form.reset(values);
  }, [editProductData, form, showProductModal]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(showProductModal && form.formState.isDirty);
  const handleClose = () => {
    if (saving || form.formState.isSubmitting) return;
    void confirmAndClose(() => setShowProductModal(false));
  };
  const submit = form.handleSubmit(
    async (values) => {
      try {
        await saveProduct(values as ProductFormValues);
        form.reset(values);
        setShowProductModal(false);
      } catch (error) {
        form.setError('root', { message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
      }
    },
    (fieldErrors) => focusFirstInvalidField(fieldErrors),
  );

  return {
    form,
    showProductModal,
    editProductId,
    saving,
    handleClose,
    submit,
  };
}
