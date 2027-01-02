// RESPONSIBILITY: Validated DTO for base64 member profile photo uploads (JPEG/PNG/WEBP, max 2 MB decoded).
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export class UploadMemberPhotoDto {
  @IsString()
  @MinLength(8)
  @MaxLength(3_200_000)
  dataBase64!: string;

  @IsString()
  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  mimeType!: 'image/jpeg' | 'image/png' | 'image/webp';
}
