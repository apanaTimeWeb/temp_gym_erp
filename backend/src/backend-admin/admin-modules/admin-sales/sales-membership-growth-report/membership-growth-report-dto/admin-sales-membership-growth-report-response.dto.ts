// RESPONSIBILITY: Swagger/OpenAPI response DTO classes for GET /api/v1/admin/reports/members{,/branch-references}.
// FLOW: OpenAPI metadata & contract docs.

import { ApiProperty } from '@nestjs/swagger';

export class MembershipGrowthRowDto {
  @ApiProperty({ format: 'uuid' }) gymId!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty() newMembers!: number;
  @ApiProperty() renewals!: number;
  @ApiProperty() exits!: number;
  @ApiProperty() netGrowth!: number;
  @ApiProperty() activeMembers!: number;
}

export class MemGrowthReportDataDto {
  @ApiProperty({ type: [MembershipGrowthRowDto] }) membershipGrowth!: MembershipGrowthRowDto[];
}

export class MemGrowthReportResponseDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: MemGrowthReportDataDto }) data!: MemGrowthReportDataDto;
  @ApiProperty() requestId!: string;
}

export class MemGrowthBranchRefItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() code!: string;
}

export class MemGrowthBranchRefsDataDto {
  @ApiProperty({ type: [MemGrowthBranchRefItemDto] }) items!: MemGrowthBranchRefItemDto[];
}

export class MemGrowthBranchRefsResponseDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: MemGrowthBranchRefsDataDto }) data!: MemGrowthBranchRefsDataDto;
  @ApiProperty() requestId!: string;
}
