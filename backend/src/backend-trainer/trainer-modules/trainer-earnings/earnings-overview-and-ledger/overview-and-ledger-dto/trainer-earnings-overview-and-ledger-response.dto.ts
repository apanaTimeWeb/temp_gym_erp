// RESPONSIBILITY: OpenAPI response DTO schemas for earnings-overview-and-ledger (Rules 82A, 109, 116).
// FLOW: @ApiResponse decorators on QueryController -> Swagger/MCP schema generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  TRAINER_EARNINGS_ENTRY_TYPES,
  TRAINER_EARNINGS_PAYOUT_STATUSES,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';

import type {
  TrainerEarningsEntryType,
  TrainerEarningsPayoutStatus,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';

export class TrainerEarningsKpisResponseDto {
  @ApiProperty({ description: 'Minor units (paise)' })
  totalEarnings!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ description: 'Minor units (paise)' })
  pendingPayouts!: number;

  @ApiProperty()
  sessionsCompleted!: number;

  @ApiProperty()
  commissionRate!: number;

  @ApiProperty({ description: 'Minor units (paise)' })
  taxDeduction!: number;

  @ApiPropertyOptional()
  bankAccount?: string;
}

export class TrainerEarningsPendingPayoutResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: '2026-12' })
  period!: string;

  @ApiProperty({ description: 'Minor units (paise)' })
  amount!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ enum: TRAINER_EARNINGS_PAYOUT_STATUSES })
  status!: TrainerEarningsPayoutStatus;

  @ApiProperty({ example: '2026-12-31' })
  dueDate!: string;
}

export class TrainerEarningsHistoryRowResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: '2026-12-31' })
  date!: string;

  @ApiProperty({ enum: TRAINER_EARNINGS_ENTRY_TYPES })
  type!: TrainerEarningsEntryType;

  @ApiProperty()
  description!: string;

  @ApiProperty({ description: 'Minor units (paise)' })
  amount!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ enum: TRAINER_EARNINGS_PAYOUT_STATUSES })
  status!: TrainerEarningsPayoutStatus;

  @ApiPropertyOptional()
  tdsDeducted?: number;

  @ApiPropertyOptional()
  netPayout?: number;

  @ApiPropertyOptional()
  invoiceNumber?: string;
}

export class TrainerEarningsDataResponseDto {
  @ApiProperty({ type: TrainerEarningsKpisResponseDto })
  kpis!: TrainerEarningsKpisResponseDto;

  @ApiProperty({ type: [TrainerEarningsPendingPayoutResponseDto] })
  pendingPayouts!: TrainerEarningsPendingPayoutResponseDto[];

  @ApiProperty({ type: [TrainerEarningsHistoryRowResponseDto] })
  history!: TrainerEarningsHistoryRowResponseDto[];

  @ApiProperty()
  historyTotal!: number;

  @ApiProperty()
  historyPage!: number;

  @ApiProperty()
  historyLimit!: number;

  @ApiProperty()
  totalPages!: number;
}
