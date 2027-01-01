// RESPONSIBILITY: Typed HTTP exceptions with canonical errorCode & i18n keys for store-products-catalog (Rules 5, 6, 107).
// FLOW: Service/Orchestrator -> throws typed exception -> GlobalExceptionFilter formats ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import {
  STORE_PRODUCT_ERROR_CODES,
  STORE_PRODUCT_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-constants/manager-store-products-catalog.constants';

/** Base exception carrying structured errorCode and i18n key without leaking internal details. */
export class ManagerStoreProductsBaseException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, errorCode: string, i18nKey: string, fallbackMessage: string) {
    super({ message: fallbackMessage, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

/** Thrown when request lacks a verified actor context. */
export class StoreProductUnauthenticatedException extends ManagerStoreProductsBaseException {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      STORE_PRODUCT_ERROR_CODES.UNAUTHENTICATED,
      STORE_PRODUCT_I18N_KEYS.UNAUTHENTICATED,
      'Authentication required.',
    );
  }
}

/** Thrown when a path `:id` is not a valid UUID. */
export class StoreProductInvalidIdException extends ManagerStoreProductsBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      STORE_PRODUCT_ERROR_CODES.INVALID_ID,
      STORE_PRODUCT_I18N_KEYS.INVALID_ID,
      'Invalid product identifier.',
    );
  }
}

/** Thrown when a PATCH body contains no fields to update. */
export class StoreProductEmptyUpdateException extends ManagerStoreProductsBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      STORE_PRODUCT_ERROR_CODES.EMPTY_UPDATE,
      STORE_PRODUCT_I18N_KEYS.EMPTY_UPDATE,
      'At least one product field must be provided for update.',
    );
  }
}

/** Thrown when a product row does not exist inside caller tenant/branch scope. */
export class StoreProductNotFoundException extends ManagerStoreProductsBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      STORE_PRODUCT_ERROR_CODES.NOT_FOUND,
      STORE_PRODUCT_I18N_KEYS.NOT_FOUND,
      'Product not found.',
    );
  }
}

/** Thrown when SKU collides with another active product in the same branch (UQ_store_prod_br_sku_active). */
export class StoreProductDuplicateSkuException extends ManagerStoreProductsBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      STORE_PRODUCT_ERROR_CODES.DUPLICATE_SKU,
      STORE_PRODUCT_I18N_KEYS.DUPLICATE_SKU,
      'A product with this SKU already exists in this branch.',
    );
  }
}

/** Thrown when a supplied image URL fails HTTPS safety checks. */
export class StoreProductInvalidImageUrlException extends ManagerStoreProductsBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      STORE_PRODUCT_ERROR_CODES.INVALID_IMAGE_URL,
      STORE_PRODUCT_I18N_KEYS.INVALID_IMAGE_URL,
      'Product image URL must use HTTPS.',
    );
  }
}

/** Thrown when a read query fails unexpectedly (never converted to empty list or zero). */
export class StoreProductQueryFailedException extends ManagerStoreProductsBaseException {
  constructor() {
    super(
      HttpStatus.INTERNAL_SERVER_ERROR,
      STORE_PRODUCT_ERROR_CODES.QUERY_FAILED,
      STORE_PRODUCT_I18N_KEYS.QUERY_FAILED,
      'Unable to load store catalog at this time.',
    );
  }
}

/** Thrown when a write mutation fails unexpectedly. */
export class StoreProductMutationFailedException extends ManagerStoreProductsBaseException {
  constructor() {
    super(
      HttpStatus.INTERNAL_SERVER_ERROR,
      STORE_PRODUCT_ERROR_CODES.MUTATION_FAILED,
      STORE_PRODUCT_I18N_KEYS.MUTATION_FAILED,
      'Unable to update store catalog at this time.',
    );
  }
}
