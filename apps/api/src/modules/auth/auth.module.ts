import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersModule } from '../users/users.module';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './strategies/jwt.strategy';
import { PermissionsGuard } from './guards/permissions.guard';
import { MailModule } from '../mail/mail.module';
import { SmsModule } from '../sms/sms.module';
import { GoogleStrategy } from './strategies/google.strategy';

@Module({
  imports: [
    MailModule,
    SmsModule,
    UsersModule,
    PassportModule,
    ConfigModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'shopsphere_super_secret_key',
      signOptions: {
        expiresIn: '1hr',
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, PermissionsGuard, GoogleStrategy],
  exports: [AuthService],
})
export class AuthModule {}
