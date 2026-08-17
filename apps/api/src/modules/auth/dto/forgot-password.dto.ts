import { IsEnum, IsNotEmpty, IsString } from 'class-validator';

import { OtpChannel } from '@prisma/client';

export class ForgotPasswordDto {
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @IsEnum(OtpChannel)
  channel: OtpChannel;
}
