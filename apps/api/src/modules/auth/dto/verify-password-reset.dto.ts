import { IsEnum, IsNotEmpty, IsString, Length } from 'class-validator';

import { OtpChannel } from '@prisma/client';

export class VerifyPasswordResetDto {
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @IsEnum(OtpChannel)
  channel: OtpChannel;

  @IsString()
  @Length(6, 6)
  otp: string;
}
