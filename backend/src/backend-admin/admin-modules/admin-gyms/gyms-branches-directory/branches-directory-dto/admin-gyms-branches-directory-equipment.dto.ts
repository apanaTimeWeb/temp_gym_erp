// RESPONSIBILITY: Validated DTOs for TENANT_DB.equipment CRUD inside admin-gyms/gyms-branches-directory (Rules 12, 46, 95).
// FLOW: POST/PATCH /api/v1/admin/branches/equipment -> ValidationPipe -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateEquipmentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ minLength: 2, maxLength: 140, example: 'Treadmill Pro X1' })
  @Transform(trimStr) @IsString() @MinLength(2) @MaxLength(140)
  name!: string;

  @ApiPropertyOptional({ maxLength: 64, example: 'EQ-TM-01' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(64)
  assetCode?: string;

  @ApiPropertyOptional({ maxLength: 64, default: 'GENERAL', example: 'CARDIO' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 10000, default: 1 })
  @IsOptional() @IsInt() @Min(1) @Max(10000)
  quantity?: number;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'MAINTENANCE', 'RETIRED'], default: 'ACTIVE' })
  @IsOptional() @IsString() @IsIn(['ACTIVE', 'MAINTENANCE', 'RETIRED'])
  status?: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED';
}

export class UpdateEquipmentDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 140 })
  @IsOptional() @Transform(trimStr) @IsString() @MinLength(2) @MaxLength(140)
  name?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(64)
  assetCode?: string | null;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 10000 })
  @IsOptional() @IsInt() @Min(1) @Max(10000)
  quantity?: number;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'MAINTENANCE', 'RETIRED'] })
  @IsOptional() @IsString() @IsIn(['ACTIVE', 'MAINTENANCE', 'RETIRED'])
  status?: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED';
}
