import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';

interface JwtRefreshPayload {
  sub: string;
  email: string;
  tokenId: string;
}

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(configService: ConfigService) {
    const jwtSecret = configService.get<string>('JWT_SECRET');
    const secretOrKey =
      configService.get<string>('JWT_REFRESH_SECRET') || (jwtSecret ? jwtSecret + '-refresh' : '');
    if (!secretOrKey) {
      throw new Error('JWT_REFRESH_SECRET (or JWT_SECRET) is not defined');
    }

    super({
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
      ignoreExpiration: false,
      secretOrKey,
      passReqToCallback: true,
    });
  }

  async validate(
    req: Request,
    payload: JwtRefreshPayload,
  ): Promise<{ sub: string; email: string; tokenId: string; refreshToken: string }> {
    const refreshToken = req.body?.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    return {
      sub: payload.sub,
      email: payload.email,
      tokenId: payload.tokenId,
      refreshToken,
    };
  }
}
