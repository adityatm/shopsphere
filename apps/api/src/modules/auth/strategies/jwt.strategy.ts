import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: (request) => {
        let token = ExtractJwt.fromAuthHeaderAsBearerToken()(request);

        if (!token) {
          token =
            request.cookies?.adminAccessToken ||
            request.cookies?.shopAccessToken;
        }

        return token;
      },

      ignoreExpiration: false,

      secretOrKey: process.env.JWT_SECRET || 'shopsphere_super_secret_key',
    });
  }

  async validate(payload: { sub: string }) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.sub,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isActive: true,
        roleId: true,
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

    if (!user || !user.isActive) {
      return null;
    }

    return {
      ...user,

      role: user.roleRelation,

      permissions:
        user.roleRelation?.rolePermissions.map(
          (item) => item.permission.name,
        ) ?? [],
    };
  }
}
