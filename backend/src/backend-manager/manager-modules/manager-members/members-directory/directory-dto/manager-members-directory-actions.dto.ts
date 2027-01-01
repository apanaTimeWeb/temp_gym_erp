// RESPONSIBILITY: Validates renew, record-payment, assign-diet, and assign-workout payloads (Rules 37, 109).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_BILLING_CYCLES,
  MANAGER_MEMBERS_LIMITS,
  type ManagerBillingCycle,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';

/** Membership renewal / upgrade request DTO. */
export class RenewMemberDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  planId!: string;

  @ApiProperty({ enum: MANAGER_BILLING_CYCLES })
  @IsIn(MANAGER_BILLING_CYCLES)
  billingCycle!: ManagerBillingCycle;

  @ApiPropertyOptional({ minimum: 1, maximum: MANAGER_MEMBERS_LIMITS.MAX_CUSTOM_DAYS })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MANAGER_MEMBERS_LIMITS.MAX_CUSTOM_DAYS)
  customDays?: number;

  @ApiProperty({ description: 'Amount paid now in integer minor units', minimum: 0 })
  @IsInt()
  @Min(0)
  @Max(MANAGER_MEMBERS_LIMITS.MAX_AMOUNT_MINOR)
  amountPaid!: number;

  @ApiProperty()
  @IsString()
  @MaxLength(40)
  paymentMethod!: string;

  @ApiPropertyOptional({ example: '2027-03-26' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  newExpiryDate?: string;
}

/** Member payment recording request DTO (integer minor units). */
export class CreateMemberPaymentDto {
  @ApiProperty({ description: 'Payment amount in integer minor units', minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(MANAGER_MEMBERS_LIMITS.MAX_AMOUNT_MINOR)
  amount!: number;

  @ApiProperty()
  @IsString()
  @MaxLength(40)
  method!: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;
}

/** Diet plan assignment DTO. */
export class AssignDietPlanDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  dietPlanId!: string;
}

/** Workout plan assignment DTO. */
export class AssignWorkoutPlanDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  workoutId!: string;
}
