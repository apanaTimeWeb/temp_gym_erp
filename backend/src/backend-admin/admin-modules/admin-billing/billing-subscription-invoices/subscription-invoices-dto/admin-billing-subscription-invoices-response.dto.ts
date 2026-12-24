// RESPONSIBILITY: Swagger OpenAPI response DTO for GET /api/v1/admin/subscriptions/fetchInvoices (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI docs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { SUB_INVOICES_STATUSES } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-constants/admin-billing-subscription-invoices.constants';

export class SubscriptionInvoiceResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'INV-2026-001' }) invoiceNo!: string;
  @ApiProperty() date!: string;
  @ApiPropertyOptional({ nullable: true }) dueDate!: string | null;
  @ApiPropertyOptional({ nullable: true }) paidAt!: string | null;
  @ApiProperty({ description: 'Integer minor units (Rule 109)' }) amount!: number;
  @ApiProperty({ example: '499900' }) amountMinor!: string;
  @ApiProperty({ example: '423644' }) subtotalMinor!: string;
  @ApiProperty({ example: '0' }) discountMinor!: string;
  @ApiProperty({ example: '76256' }) taxMinor!: string;
  @ApiProperty({ description: 'Integer minor units' }) taxAmount!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ enum: SUB_INVOICES_STATUSES }) status!: string;
  @ApiProperty({ example: 'RECURRING' }) invoiceType!: string;
  @ApiProperty() planName!: string;
  @ApiProperty({ enum: ['MONTHLY', 'ANNUAL'] }) billingCycle!: string;
  @ApiPropertyOptional({ nullable: true, description: 'Always null on list; private pdf_object_key never leaked (Rule 32)' }) pdfUrl!: string | null;
  @ApiProperty() hasPdf!: boolean;
  @ApiPropertyOptional({ nullable: true }) notes!: string | null;
}
