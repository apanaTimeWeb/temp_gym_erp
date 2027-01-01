// RESPONSIBILITY: PII-safe OpenAPI/Swagger response DTO schemas for finance-payments (Rules 12, 35, 82A, 109, 116).
// FLOW: QueryController declares @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  PaymentMethod,
  PaymentStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/payment.entity';

import type {
  PaymentsListData,
  PaymentWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types';

export class PaymentMemberResponseDto {
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true, example: 'r***@example.com' }) email!: string | null;
  @ApiProperty({ example: '••••••3210' }) phone!: string;
  @ApiPropertyOptional() plan?: { name: string };
}

export class PaymentResponseDto implements PaymentWire {
  @ApiProperty() id!: string;
  @ApiProperty({ nullable: true }) memberId!: string | null;
  @ApiProperty() branchId!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() amountMinor!: number;
  @ApiProperty() feeMinor!: number;
  @ApiProperty() gstAmount!: number;
  @ApiProperty() gstAmountMinor!: number;
  @ApiProperty() taxRateBps!: number;
  @ApiProperty() taxRate!: number;
  @ApiProperty() discountApplied!: number;
  @ApiProperty() discountMinor!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ enum: PaymentMethod }) method!: PaymentMethod;
  @ApiProperty({ enum: PaymentMethod }) paymentMode!: PaymentMethod;
  @ApiProperty({ enum: ['PAYMENT', 'REFUND'] }) type!: 'PAYMENT' | 'REFUND';
  @ApiProperty({ enum: PaymentStatus }) status!: PaymentStatus;
  @ApiProperty() invoiceNo!: string;
  @ApiProperty({ nullable: true }) invoiceNumber!: string | null;
  @ApiProperty({ nullable: true }) receiptNumber!: string | null;
  @ApiProperty({ nullable: true }) couponCode!: string | null;
  @ApiProperty({ nullable: true }) hsnCode!: string | null;
  @ApiProperty({ nullable: true }) notes!: string | null;
  @ApiProperty({ nullable: true }) paidAt!: string | null;
  @ApiProperty({ nullable: true }) refundReason!: string | null;
  @ApiProperty({ nullable: true }) reversalJournalId!: string | null;
  @ApiPropertyOptional({ type: PaymentMemberResponseDto }) member?: PaymentMemberResponseDto;
}

export class PaymentsListDataResponseDto implements PaymentsListData {
  @ApiProperty({ type: [PaymentResponseDto] }) payments!: PaymentResponseDto[];
  @ApiProperty() total!: number;
}
