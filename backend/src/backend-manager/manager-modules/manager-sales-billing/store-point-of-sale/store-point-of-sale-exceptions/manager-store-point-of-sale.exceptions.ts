// RESPONSIBILITY: Typed HTTP exceptions for manager store-point-of-sale (Rules 5, 6, 11, 107).
// FLOW: Controller/Orchestrator -> throw StorePos*Exception -> ValidationExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { STORE_POS_ERROR_CODES } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale.constants';

function buildPosException(
  status: HttpStatus,
  error: string,
  errorCode: string,
  message: string,
  i18nKey: string,
): HttpException {
  return new HttpException({ message, error, errorCode, i18nKey, statusCode: status }, status);
}

export class StorePosUnauthenticatedException extends HttpException {
  constructor() {
    super(buildPosException(HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED, STORE_POS_ERROR_CODES.UNAUTHENTICATED, 'Authentication is required.', 'errors.unauthenticated').getResponse(), HttpStatus.UNAUTHORIZED);
  }
}

export class StorePosInvalidOrderException extends HttpException {
  constructor(message = 'Order items must contain valid positive integer quantities.') {
    super(buildPosException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, STORE_POS_ERROR_CODES.INVALID_ORDER, message, 'errors.invalidOrder').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class StorePosInvalidPaymentMethodException extends HttpException {
  constructor() {
    super(buildPosException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, STORE_POS_ERROR_CODES.INVALID_PAYMENT_METHOD, 'Unsupported payment method.', 'errors.invalidPaymentMethod').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class StorePosInvalidMemberIdException extends HttpException {
  constructor() {
    super(buildPosException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, STORE_POS_ERROR_CODES.INVALID_MEMBER_ID, 'Selected member was not found in this branch.', 'errors.invalidMemberId').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class StorePosMixedCurrencyException extends HttpException {
  constructor() {
    super(buildPosException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, STORE_POS_ERROR_CODES.MIXED_CURRENCY, 'All items in a single order must share the same currency.', 'errors.mixedCurrency').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class StorePosInvalidTotalException extends HttpException {
  constructor() {
    super(buildPosException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, STORE_POS_ERROR_CODES.INVALID_TOTAL, 'Calculated order total is out of safe range.', 'errors.invalidTotal').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class StorePosProductUnavailableException extends HttpException {
  constructor() {
    super(buildPosException(HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, STORE_POS_ERROR_CODES.PRODUCT_UNAVAILABLE, 'One or more selected products are unavailable in this branch.', 'errors.productUnavailable').getResponse(), HttpStatus.NOT_FOUND);
  }
}

export class StorePosInsufficientStockException extends HttpException {
  constructor(productName: string) {
    super(buildPosException(HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT, STORE_POS_ERROR_CODES.INSUFFICIENT_STOCK, `Insufficient stock for ${productName}.`, 'errors.insufficientStock').getResponse(), HttpStatus.CONFLICT);
  }
}

export class StorePosOrderNumberConflictException extends HttpException {
  constructor() {
    super(buildPosException(HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT, STORE_POS_ERROR_CODES.ORDER_NUMBER_CONFLICT, 'Order number conflict; please retry.', 'errors.orderNumberConflict').getResponse(), HttpStatus.CONFLICT);
  }
}

export class StorePosCheckoutFailedException extends HttpException {
  constructor() {
    super(buildPosException(HttpStatus.INTERNAL_SERVER_ERROR, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, STORE_POS_ERROR_CODES.CHECKOUT_FAILED, 'Unable to place store order right now.', 'errors.checkoutFailed').getResponse(), HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
