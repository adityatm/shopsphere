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
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { VerifyPasswordResetDto } from './dto/verify-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';

import { Permissions } from './decorators/permissions.decorator';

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

  // =========================================================
  // REGISTER
  // =========================================================

  @Post('register')
  @ApiOperation({
    summary: 'Register a new user',
  })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully.',
  })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // =========================================================
  // SHOP LOGIN
  // =========================================================

  @Post('login')
  @ApiOperation({
    summary: 'Shop user login',
  })
  @ApiResponse({
    status: 200,
    description: 'Shop login successful.',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid email or password.',
  })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto);

    res.cookie('shopAccessToken', result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      message: result.message,
      user: result.user,
    };
  }

  // =========================================================
  // SHOP LOGOUT
  // =========================================================

  @Post('logout')
  @ApiOperation({
    summary: 'Shop user logout',
  })
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('shopAccessToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });

    return {
      message: 'Shop logout successful',
    };
  }

  // =========================================================
  // SHOP PROFILE
  // =========================================================

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get shop user profile',
  })
  @ApiResponse({
    status: 200,
    description: 'Shop profile returned successfully.',
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication required.',
  })
  profile(@Req() req: any) {
    return req.user;
  }

  // =========================================================
  // ADMIN LOGIN
  // =========================================================

  @Post('admin/login')
  @ApiOperation({
    summary: 'Admin login',
  })
  @ApiResponse({
    status: 200,
    description: 'Admin login successful.',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials or no admin access.',
  })
  async adminLogin(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.adminLogin(dto);

    res.cookie('adminAccessToken', result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      message: result.message,
      user: result.user,
    };
  }

  // =========================================================
  // ADMIN LOGOUT
  // =========================================================

  @Post('admin/logout')
  @ApiOperation({
    summary: 'Admin logout',
  })
  async adminLogout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('adminAccessToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });

    return {
      message: 'Admin logout successful',
    };
  }

  // =========================================================
  // ADMIN PROFILE
  // =========================================================

  @Get('admin/profile')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get admin profile',
  })
  @ApiResponse({
    status: 200,
    description: 'Admin profile returned successfully.',
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication required.',
  })
  @ApiResponse({
    status: 403,
    description: 'Admin permission required.',
  })
  adminProfile(@Req() req: any) {
    return req.user;
  }

  // =========================================================
  // ADMIN PERMISSION TEST
  // =========================================================

  @Get('admin/permission-test')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('order:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Test admin permission',
  })
  async permissionTest(@Req() req: any) {
    return {
      message: 'Permission access granted',
      user: req.user,
    };
  }

  // =========================================================
  // FORGOT PASSWORD
  // =========================================================

  @Post('forgot-password')
  @ApiOperation({
    summary: 'Request password reset',
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  // =========================================================
  // VERIFY PASSWORD RESET
  // =========================================================

  @Post('verify-password-reset')
  @ApiOperation({
    summary: 'Verify password reset OTP',
  })
  async verifyPasswordReset(@Body() dto: VerifyPasswordResetDto) {
    return this.authService.verifyPasswordReset(dto);
  }

  // =========================================================
  // RESET PASSWORD
  // =========================================================

  @Post('reset-password')
  @ApiOperation({
    summary: 'Reset password',
  })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  // =========================================================
  // GOOGLE LOGIN
  // =========================================================

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin() {
    // Google redirects automatically
  }

  // =========================================================
  // GOOGLE CALLBACK
  // =========================================================

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(@Req() req: GoogleRequest, @Res() res: Response) {
    const result = await this.authService.googleLogin(req.user);

    res.cookie('shopAccessToken', result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    return res.redirect(`${frontendUrl}/shop/auth/success`);
  }
}
