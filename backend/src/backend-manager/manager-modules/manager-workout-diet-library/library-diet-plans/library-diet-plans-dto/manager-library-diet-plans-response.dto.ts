// RESPONSIBILITY: Swagger OpenAPI response envelope DTOs for library-diet-plans (Rule 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class DietPlanItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() goal!: string;
  @ApiPropertyOptional() calories?: number;
  @ApiPropertyOptional() protein?: number;
  @ApiPropertyOptional() carbs?: number;
  @ApiPropertyOptional() fats?: number;
  @ApiPropertyOptional() description?: string;
  @ApiProperty({ type: [Object], description: 'Array of strings or DietMeal objects.' }) meals!: unknown[];
  @ApiProperty() isActive!: boolean;
  @ApiProperty() deletionRequested!: boolean;
  @ApiPropertyOptional() deletionReason?: string;
  @ApiPropertyOptional() createdBy?: string;
}

export class DietPlanResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: DietPlanItemDto }) data!: DietPlanItemDto;
  @ApiProperty() requestId!: string;
}

export class DietPlanListPayloadDto {
  @ApiProperty({ type: [DietPlanItemDto] }) dietPlans!: DietPlanItemDto[];
  @ApiProperty() total!: number;
}

export class DietPlanListResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: DietPlanListPayloadDto }) data!: DietPlanListPayloadDto;
  @ApiProperty() requestId!: string;
}

export class DietPlanDeleteResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ example: { id: 'uuid' } }) data!: { id: string };
  @ApiProperty() requestId!: string;
}
