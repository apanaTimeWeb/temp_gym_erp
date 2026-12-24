// RESPONSIBILITY: Swagger OpenAPI response DTOs for communication-whatsapp-campaigns (Rules 67, 82A).
// FLOW: QueryController @ApiResponse -> OpenAPI docs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CampaignAudienceCode } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';
import { CampaignTemplateType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/campaign-template.entity';

export class CampaignAudienceResponseDto {
  @ApiProperty({ enum: CampaignAudienceCode }) id!: CampaignAudienceCode;
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty() memberCount!: number;
}

export class CampaignTemplateResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() body!: string;
  @ApiProperty({ enum: CampaignTemplateType }) type!: CampaignTemplateType;
  @ApiPropertyOptional({ nullable: true, format: 'uuid' }) branchId!: string | null;
  @ApiProperty() sortOrder!: number;
}

export class CampaignRecipientItemResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ example: '••••••3210' }) phone!: string;
  @ApiProperty() branchName!: string;
}

export class CampaignRecipientsDataResponseDto {
  @ApiProperty({ type: [CampaignRecipientItemResponseDto] }) recipients!: CampaignRecipientItemResponseDto[];
}
