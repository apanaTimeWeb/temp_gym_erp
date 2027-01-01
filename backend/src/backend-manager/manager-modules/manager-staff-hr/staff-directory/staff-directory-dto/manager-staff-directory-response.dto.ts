// RESPONSIBILITY: Swagger/OpenAPI response DTOs for staff-directory endpoints (Rules 53, 67, 82A).
// FLOW: Query/Command Controllers -> document safe staff responses (zero raw decrypted KYC).

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StaffResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() role!: string;
  @ApiProperty({ example: 2500000 }) salary!: number;
  @ApiProperty() branch!: string;
  @ApiProperty() gender!: string;
  @ApiProperty() joinDate!: string;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ example: 'Monthly' }) salaryType!: string;
  @ApiProperty({ example: 0 }) currentDue!: number;
  @ApiProperty({ example: 0 }) advanceSalary!: number;
  @ApiPropertyOptional() hasAadhaar?: boolean;
  @ApiPropertyOptional() hasPan?: boolean;
  @ApiPropertyOptional() hasBankAccount?: boolean;
  @ApiPropertyOptional() hasUpiId?: boolean;
}

export class StaffListResponseDto {
  @ApiProperty({ type: [StaffResponseDto] }) staff!: StaffResponseDto[];
  @ApiProperty({ example: 10 }) total!: number;
}

export class StaffDeleteResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
}

export class StaffAttendanceHistoryResponseDto {
  @ApiProperty({ type: [Object] }) history!: Record<string, unknown>[];
}
