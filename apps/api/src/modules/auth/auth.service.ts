import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { VerifyPasswordResetDto } from './dto/verify-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { randomInt, randomUUID } from 'crypto';
import { MailService } from '../mail/mail.service';
import { SmsService } from '../sms/sms.service';
import { OtpChannel } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly smsService: SmsService,
  ) {}

  // Generate a JWT access token for the authenticated user
  private async generateAccessToken(user: { id: string; email: string }) {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });
  }

  private async authenticateUser(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      throw new BadRequestException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new BadRequestException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const userWithRole = await this.prisma.user.findUnique({
      where: {
        id: user.id,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,

        roleRelation: {
          select: {
            id: true,
            name: true,
            description: true,

            rolePermissions: {
              select: {
                permission: {
                  select: {
                    id: true,
                    name: true,
                    description: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!userWithRole) {
      throw new UnauthorizedException('User not found');
    }

    return {
      id: userWithRole.id,
      email: userWithRole.email,
      firstName: userWithRole.firstName,
      lastName: userWithRole.lastName,

      role: userWithRole.roleRelation
        ? {
            id: userWithRole.roleRelation.id,
            name: userWithRole.roleRelation.name,
            description: userWithRole.roleRelation.description,
          }
        : null,

      permissions:
        userWithRole.roleRelation?.rolePermissions.map(
          (item) => item.permission.name,
        ) ?? [],
    };
  }

  async adminLogin(dto: LoginDto) {
    const user = await this.authenticateUser(dto);

    const adminPermissions = [
      'dashboard:read',
      'product:create',
      'product:read',
      'product:update',
      'product:delete',
      'category:create',
      'category:read',
      'category:update',
      'category:delete',
      'order:read',
      'order:update',
      'order:cancel',
      'inventory:read',
      'inventory:update',
      'user:read',
      'user:update',
      'payments:read',
      'payments:refund',
    ];

    const hasAdminAccess = user.permissions.some((permission) =>
      adminPermissions.includes(permission),
    );

    if (!hasAdminAccess) {
      throw new UnauthorizedException(
        'You do not have permission to access the admin panel',
      );
    }

    const accessToken = await this.generateAccessToken(user);

    return {
      message: 'Admin login successful',
      accessToken,
      user,
    };
  }

  // Register a new user
  async register(dto: RegisterDto) {
    const existingUser = await this.usersService.findByEmail(dto.email);

    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    if (dto.phone) {
      const existingPhone = await this.usersService.findByPhone(dto.phone);

      if (existingPhone) {
        throw new BadRequestException('Phone number already exists');
      }
    }
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.usersService.create({
      email: dto.email,
      phone: dto.phone,
      password: hashedPassword,
      firstName: dto.firstName,
      lastName: dto.lastName,
    });

    const accessToken = await this.generateAccessToken(user);

    return {
      message: 'User registered successfully',
      accessToken,
      user,
    };
  }

  // Login an existing user
  // Login an existing user
  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      throw new BadRequestException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new BadRequestException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const accessToken = await this.generateAccessToken(user);

    // Fetch complete role + permissions
    const userWithRole = await this.prisma.user.findUnique({
      where: {
        id: user.id,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,

        roleRelation: {
          select: {
            id: true,
            name: true,
            description: true,

            rolePermissions: {
              select: {
                permission: {
                  select: {
                    id: true,
                    name: true,
                    description: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!userWithRole) {
      throw new UnauthorizedException('User not found');
    }

    return {
      message: 'Login successful',

      accessToken,

      user: {
        id: userWithRole.id,
        email: userWithRole.email,
        firstName: userWithRole.firstName,
        lastName: userWithRole.lastName,

        role: userWithRole.roleRelation
          ? {
              id: userWithRole.roleRelation.id,
              name: userWithRole.roleRelation.name,
              description: userWithRole.roleRelation.description,
            }
          : null,

        permissions:
          userWithRole.roleRelation?.rolePermissions.map(
            (item) => item.permission.name,
          ) ?? [],
      },
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const { identifier, channel } = dto;

    const user =
      channel === OtpChannel.EMAIL
        ? await this.prisma.user.findUnique({
            where: {
              email: identifier,
            },
          })
        : await this.prisma.user.findUnique({
            where: {
              phone: identifier,
            },
          });

    // Generic response
    if (!user) {
      return {
        message: 'If the account exists, an OTP has been sent.',
      };
    }

    // SMS requested but phone is not available
    if (channel === OtpChannel.SMS && !user.phone) {
      return {
        message: 'If the account exists, an OTP has been sent.',
      };
    }

    // Generate 6-digit OTP
    const otp = randomInt(100000, 1000000).toString();

    // Hash OTP before storing
    const otpHash = await bcrypt.hash(otp, 10);

    // Remove previous unverified OTP
    await this.prisma.passwordResetOtp.deleteMany({
      where: {
        userId: user.id,
        channel,
        verifiedAt: null,
      },
    });

    // Save OTP
    await this.prisma.passwordResetOtp.create({
      data: {
        userId: user.id,
        channel,
        identifier,
        otpHash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    // Send OTP according to channel
    if (channel === OtpChannel.EMAIL) {
      await this.mailService.sendPasswordResetOtp(user.email, otp);
    }

    if (channel === OtpChannel.SMS) {
      await this.smsService.sendPasswordResetOtp(user.phone!, otp);
    }

    return {
      message: 'If the account exists, an OTP has been sent.',
    };
  }

  // Verify Password Reset
  async verifyPasswordReset(dto: VerifyPasswordResetDto) {
    const { identifier, channel, otp } = dto;

    const resetOtp = await this.prisma.passwordResetOtp.findFirst({
      where: {
        identifier,
        channel,
        verifiedAt: null,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!resetOtp) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    if (resetOtp.expiresAt < new Date()) {
      throw new BadRequestException('OTP has expired');
    }

    if (resetOtp.attempts >= 5) {
      throw new BadRequestException('Too many OTP attempts');
    }

    const isValid = await bcrypt.compare(otp, resetOtp.otpHash);

    if (!isValid) {
      await this.prisma.passwordResetOtp.update({
        where: {
          id: resetOtp.id,
        },
        data: {
          attempts: {
            increment: 1,
          },
        },
      });

      throw new BadRequestException('Invalid OTP');
    }

    // Generate reset token
    const resetToken = randomUUID();

    // Store only hashed reset token
    const resetTokenHash = await bcrypt.hash(resetToken, 12);

    await this.prisma.passwordResetOtp.update({
      where: {
        id: resetOtp.id,
      },
      data: {
        verifiedAt: new Date(),

        resetTokenHash,

        resetTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    return {
      message: 'OTP verified successfully',
      resetToken,
    };
  }

  // reset password
  async resetPassword(dto: ResetPasswordDto) {
    const { resetToken, newPassword } = dto;

    const resetRecords = await this.prisma.passwordResetOtp.findMany({
      where: {
        verifiedAt: {
          not: null,
        },
        resetTokenHash: {
          not: null,
        },
        resetTokenExpiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    let resetRecord: (typeof resetRecords)[number] | null = null;

    for (const record of resetRecords) {
      if (!record.resetTokenHash) {
        continue;
      }

      const isValid = await bcrypt.compare(resetToken, record.resetTokenHash);

      if (isValid) {
        resetRecord = record;
        break;
      }
    }

    if (!resetRecord) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: {
          id: resetRecord.userId,
        },
        data: {
          password: hashedPassword,
        },
      }),

      this.prisma.passwordResetOtp.update({
        where: {
          id: resetRecord.id,
        },
        data: {
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        },
      }),
    ]);

    return {
      message: 'Password reset successfully',
    };
  }

  async googleLogin(googleUser: {
    googleId: string;
    email: string;
    firstName?: string;
    lastName?: string;
    picture?: string;
  }) {
    const { googleId, email, firstName, lastName } = googleUser;

    // 1. Check if Google account is already linked
    const existingOAuthAccount = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: 'GOOGLE',
          providerAccountId: googleId,
        },
      },
      include: {
        user: true,
      },
    });

    if (existingOAuthAccount) {
      const user = existingOAuthAccount.user;

      if (!user.isActive) {
        throw new UnauthorizedException('User account is inactive');
      }

      const accessToken = await this.generateAccessToken(user);

      return {
        message: 'Google login successful',
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      };
    }

    // 2. Check if user already exists with same email
    let user = await this.prisma.user.findUnique({
      where: {
        email,
      },
    });

    // 3. Create new user if email doesn't exist
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          password: '',
          firstName: firstName || '',
          lastName: lastName || null,
          isActive: true,
        },
      });
    }

    // 4. Check user status
    if (!user.isActive) {
      throw new UnauthorizedException('User account is inactive');
    }

    // 5. Link Google account
    await this.prisma.oAuthAccount.create({
      data: {
        provider: 'GOOGLE',
        providerAccountId: googleId,
        userId: user.id,
      },
    });

    // 6. Generate ShopSphere JWT
    const accessToken = await this.generateAccessToken(user);

    return {
      message: 'Google login successful',
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }
}
