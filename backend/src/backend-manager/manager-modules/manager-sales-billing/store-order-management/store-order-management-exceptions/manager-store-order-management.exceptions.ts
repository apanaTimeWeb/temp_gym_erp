// RESPONSIBILITY: Typed HTTP exceptions with canonical errorCode & i18n keys for store-order-management (Rules 5, 6, 107).
// FLOW: Service -> throws typed exception -> GlobalExceptionFilter formats ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import {
  STORE_ORDER_ERROR_CODES,
  STORE_ORDER_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-constants/manager-store-order-management.constants';

/** Base exception carrying structured errorCode and i18n key without leaking internal details. */
export class ManagerStoreOrderBaseException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, errorCode: string, i18nKey: string, fallbackMessage: string) {
    super({ message: fallbackMessage, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

/** Thrown when request lacks a verified actor context. */
export class StoreOrderUnauthenticatedException extends ManagerStoreOrderBaseException {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      STORE_ORDER_ERROR_CODES.UNAUTHENTICATED,
      STORE_ORDER_I18N_KEYS.UNAUTHENTICATED,
      'Authentication required.',
    );
  }
}

/** Thrown when a path `:id` is not a valid UUID. */
export class StoreOrderInvalidIdException extends ManagerStoreOrderBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      STORE_ORDER_ERROR_CODES.INVALID_ID,
      STORE_ORDER_I18N_KEYS.INVALID_ID,
      'Invalid order identifier.',
    );
  }
}

/** Thrown when `startDate` is after `endDate`. */
export class StoreOrderInvalidDateRangeException extends ManagerStoreOrderBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      STORE_ORDER_ERROR_CODES.INVALID_DATE_RANGE,
      STORE_ORDER_I18N_KEYS.INVALID_DATE_RANGE,
      'Start date cannot be after end date.',
    );
  }
}

/** Thrown when an order row does not exist inside caller tenant/branch scope. */
export class StoreOrderNotFoundException extends ManagerStoreOrderBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      STORE_ORDER_ERROR_CODES.NOT_FOUND,
      STORE_ORDER_I18N_KEYS.NOT_FOUND,
      'Order not found.',
    );
  }
}

/** Thrown when a read query fails unexpectedly (never converted into empty array). */
export class StoreOrderQueryFailedException extends ManagerStoreOrderBaseException {
  constructor() {
    super(
      HttpStatus.INTERNAL_SERVER_ERROR,
      STORE_ORDER_ERROR_CODES.QUERY_FAILED,
      STORE_ORDER_I18N_KEYS.QUERY_FAILED,
      'Unable to load store orders at this time.',
    );
  }
}
