// RESPONSIBILITY: OpenAPI/Swagger response DTOs matching FE Payment, FinanceSummary, and Export shapes (Rule 116).
// FLOW: Controllers -> @ApiResponse({ type }) -> Swagger specification.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Serialized payment record matching FE paymentSchema. */
export class FinancePaymentResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  memberId!: string;

  @ApiProperty({ description: 'Integer minor units' })
  amount!: number;

  @ApiProperty()
  method!: string;

  @ApiProperty()
  status!: string;

  @ApiProperty()
  invoiceNumber!: string;

  @ApiProperty()
  paidAt!: string;

  @ApiProperty({ description: 'Integer minor units' })
  gstAmount!: number;

  @ApiProperty({ description: 'Integer minor units' })
  discountAmount!: number;

  @ApiProperty({ description: 'Integer minor units' })
  taxableAmount!: number;

  @ApiPropertyOptional()
  notes?: string;

  @ApiPropertyOptional()
  receiptNumber?: string;

  @ApiPropertyOptional()
  couponCode?: string;
}

/** Serialized payments list payload. */
export class FinancePaymentsListResponseDto {
  @ApiProperty({ type: [FinancePaymentResponseDto] })
  payments!: FinancePaymentResponseDto[];

  @ApiProperty()
  total!: number;
}

/** Serialized financial summary payload matching FE financeSummarySchema. */
export class FinanceSummaryResponseDto {
  @ApiProperty({ description: 'Rule 118 net settled total revenue in integer minor units' })
  totalRevenue!: number;

  @ApiProperty({ description: 'Rule 118 net settled monthly revenue in integer minor units' })
  monthlyRevenue!: number;

  @ApiProperty({ description: 'Outstanding dues from members.cached_due_minor' })
  pendingAmount!: number;

  @ApiProperty()
  totalPayments!: number;

  @ApiProperty()
  gstCollected!: number;

  @ApiProperty()
  totalRefunds!: number;

  @ApiProperty()
  netRevenue!: number;

  @ApiProperty()
  revenueByMethod!: Record<string, number>;

  @ApiProperty()
  monthlyData!: Array<{ month: string; revenue: number; expenses: number }>;

  @ApiProperty()
  defaulters!: Array<Record<string, unknown>>;
}

/** Serialized export URL payload. */
export class FinanceExportResponseDto {
  @ApiProperty()
  url!: string;
}
