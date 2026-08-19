import {
  Body,
  Controller,
  Post,
  Get,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { Permissions } from './decorators/permissions.decorator';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { VerifyPasswordResetDto } from './dto/verify-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Request, Response } from 'express';
import { GoogleUser } from './strategies/google.strategy';
import { ConfigService } from '@nestjs/config';

type GoogleRequest = Request & {
  user: GoogleUser;
};
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('register')
  @ApiOperation({
    summary: 'Register a new user',
    description:
      'Create a new ShopSphere user account using email, password, and personal details.',
  })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data or validation failed.',
  })
  @ApiResponse({
    status: 409,
    description: 'User with the given email or phone already exists.',
  })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @ApiOperation({
    summary: 'Login user',
    description:
      'Authenticate a user using email and password and return an access token.',
  })
  @ApiResponse({
    status: 200,
    description: 'Login successful.',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid email or password.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data.',
  })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get logged-in user profile',
    description:
      'Return the profile information of the currently authenticated user.',
  })
  @ApiResponse({
    status: 200,
    description: 'User profile returned successfully.',
  })
  @ApiResponse({
    status: 401,
    description: 'JWT token is missing or invalid.',
  })
  profile(@Req() req: any) {
    return req.user;
  }

  @Get('admin/permission-test')
  @UseGuards(PermissionsGuard)
  @Permissions('order:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Test order read permission',
    description:
      'Verify whether the authenticated user has the order:read permission.',
  })
  @ApiResponse({
    status: 200,
    description: 'Permission access granted.',
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication required.',
  })
  @ApiResponse({
    status: 403,
    description: 'User does not have the required permission.',
  })
  permissionTest(@Req() req: any) {
    return {
      message: 'Permission access granted',
      user: req.user,
    };
  }

  // =========================
  // FORGOT PASSWORD
  // =========================
  @Post('forgot-password')
  @ApiOperation({
    summary: 'Request password reset',
    description: 'Send a password reset OTP to the registered user email.',
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset OTP request processed successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid email address.',
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  // =========================
  // VERIFY PASSWORD RESET OTP
  // =========================
  @Post('verify-password-reset')
  @ApiOperation({
    summary: 'Verify password reset OTP',
    description: 'Verify the OTP received for password reset.',
  })
  @ApiResponse({
    status: 200,
    description: 'OTP verified successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or expired OTP.',
  })
  async verifyPasswordReset(@Body() dto: VerifyPasswordResetDto) {
    return this.authService.verifyPasswordReset(dto);
  }

  // =========================
  // RESET PASSWORD
  // =========================
  @Post('reset-password')
  @ApiOperation({
    summary: 'Reset user password',
    description:
      'Set a new password after successfully verifying the password reset OTP.',
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid reset data or expired reset request.',
  })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin() {
    // Google par redirect automatically hoga
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(@Req() req: GoogleRequest, @Res() res: Response) {
    const result = await this.authService.googleLogin(req.user);

    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    return res.redirect(`${frontendUrl}/auth/success`);
  }
}
