// RESPONSIBILITY: Validates member update, trainer note creation, and broadcast request payloads with mass-assignment protection (Rules 3, 12, 37).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted) -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import {
  TRAINER_MEMBERS_BOUNDS,
  TRAINER_MEMBERS_BROADCAST_AUDIENCES,
  TRAINER_MEMBERS_BROADCAST_CHANNELS,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-constants/trainer-members-directory-and-profile.constants';

import type {
  TrainerMembersBroadcastAudience,
  TrainerMembersBroadcastChannel,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';

/** Nested fitness assessment DTO matching FE TrainerMembersTrainerMemberAssessmentSchema. */
export class TrainerMemberAssessmentInputDto {
  @ApiPropertyOptional({ maxLength: 1000 }) @IsOptional() @IsString() @MaxLength(1000) medicalHistory?: string;
  @ApiPropertyOptional({ maxLength: 500 }) @IsOptional() @IsString() @MaxLength(500) pastInjuries?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() vo2Max?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() flexibility?: number;
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) coreStrength?: string;
  @ApiPropertyOptional({ maxLength: 500 }) @IsOptional() @IsString() @MaxLength(500) fitnessGoals?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() parqHeartCondition?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() parqChestPainActivity?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() parqChestPainRest?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() parqDizzinessOrBalance?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() parqBoneOrJointIssue?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() parqMedicationPrescribed?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() parqOtherReason?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() parqCleared?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() medicalClearanceRequired?: boolean;
}

/** Restricted trainer-permitted fields for PATCH /api/v1/trainer/trainer_members/:id (blocks status/money/blacklist tampering). */
export class UpdateTrainerMemberDto {
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MinLength(1) @MaxLength(120) name?: string;
  @ApiPropertyOptional({ maxLength: 254 }) @IsOptional() @IsEmail() @MaxLength(254) email?: string;
  @ApiPropertyOptional({ maxLength: 20 }) @IsOptional() @IsString() @MaxLength(20) phone?: string;
  @ApiPropertyOptional({ maxLength: 24 }) @IsOptional() @IsString() @MaxLength(24) gender?: string;
  @ApiPropertyOptional({ maxLength: 500 }) @IsOptional() @IsString() @MaxLength(500) address?: string;
  @ApiPropertyOptional({ maxLength: 8 }) @IsOptional() @IsString() @MaxLength(8) bloodGroup?: string;
  @ApiPropertyOptional({ maxLength: 160 }) @IsOptional() @IsString() @MaxLength(160) emergencyContact?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) medicalHistory?: string[];
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) @IsOptional() @IsUUID() assignedDietId?: string | null;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) @IsOptional() @IsUUID() assignedWorkoutId?: string | null;

  @ApiPropertyOptional({ type: TrainerMemberAssessmentInputDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TrainerMemberAssessmentInputDto)
  assessment?: TrainerMemberAssessmentInputDto;
}

/** Request DTO for POST /api/v1/trainer/trainer_members/:id/notes. */
export class CreateTrainerMemberNoteDto {
  @ApiProperty({ minLength: 1, maxLength: TRAINER_MEMBERS_BOUNDS.MAX_NOTE_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(TRAINER_MEMBERS_BOUNDS.MAX_NOTE_LENGTH)
  text!: string;
}

/** Request DTO for POST /api/v1/trainer/trainer_members/broadcast. */
export class SendTrainerBroadcastDto {
  @ApiPropertyOptional({ maxLength: TRAINER_MEMBERS_BOUNDS.MAX_SUBJECT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(TRAINER_MEMBERS_BOUNDS.MAX_SUBJECT_LENGTH)
  subject?: string;

  @ApiProperty({ minLength: 1, maxLength: TRAINER_MEMBERS_BOUNDS.MAX_MESSAGE_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(TRAINER_MEMBERS_BOUNDS.MAX_MESSAGE_LENGTH)
  message!: string;

  @ApiProperty({ enum: TRAINER_MEMBERS_BROADCAST_AUDIENCES })
  @IsIn(TRAINER_MEMBERS_BROADCAST_AUDIENCES)
  audience!: TrainerMembersBroadcastAudience;

  @ApiProperty({ enum: TRAINER_MEMBERS_BROADCAST_CHANNELS })
  @IsIn(TRAINER_MEMBERS_BROADCAST_CHANNELS)
  channel!: TrainerMembersBroadcastChannel;
}
