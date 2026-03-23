import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../database/prisma.service.js';
import { hashValue, compareHash } from '../../common/utils/index.js';
import { ERROR_CODES } from '../../common/constants/index.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { AuthResponseDto } from './dto/auth-response.dto.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existingUser = await this.prisma.client.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException({
        errorCode: ERROR_CODES.DUPLICATE_ENTRY,
        message: 'A user with this email already exists',
      });
    }

    const hashedPassword = await hashValue(dto.password);

    const user = await this.prisma.client.user.create({
      data: {
        email: dto.email.toLowerCase(),
        name: dto.name,
        password: hashedPassword,
      },
    });

    const tokens = await this.generateTokens(user.id, user.email, user.name, user.role);
    this.logger.log(`User registered: ${user.email}`);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async validateUser(
    email: string,
    password: string,
  ): Promise<{ id: string; email: string; name: string; role: string } | null> {
    const user = await this.prisma.client.user.findFirst({
      where: {
        email: email.toLowerCase(),
        deletedAt: null,
      },
    });

    if (!user) return null;

    if (!user.isActive) {
      throw new ForbiddenException({
        errorCode: ERROR_CODES.ACCOUNT_INACTIVE,
        message: 'Account is inactive. Please contact support.',
      });
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remainingMinutes = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / (1000 * 60),
      );
      throw new ForbiddenException({
        errorCode: ERROR_CODES.ACCOUNT_LOCKED,
        message: `Account is locked. Try again in ${remainingMinutes} minute(s).`,
      });
    }

    const isPasswordValid = await compareHash(password, user.password);

    if (!isPasswordValid) {
      const failedAttempts = user.loginAttempts + 1;
      const updateData: Record<string, any> = { loginAttempts: failedAttempts };

      if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
        updateData.lockedUntil = new Date(
          Date.now() + LOCKOUT_DURATION_MINUTES * 60 * 1000,
        );
        this.logger.warn(
          `Account locked for user ${user.email} after ${failedAttempts} failed attempts`,
        );
      }

      await this.prisma.client.user.update({
        where: { id: user.id },
        data: updateData,
      });

      return null;
    }

    if (user.loginAttempts > 0 || user.lockedUntil) {
      await this.prisma.client.user.update({
        where: { id: user.id },
        data: {
          loginAttempts: 0,
          lockedUntil: null,
          lastLoginAt: new Date(),
        },
      });
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  }

  async login(user: {
    id: string;
    email: string;
    name: string;
    role: string;
  }): Promise<AuthResponseDto> {
    const tokens = await this.generateTokens(user.id, user.email, user.name, user.role);
    this.logger.log(`User logged in: ${user.email}`);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async refresh(userId: string, tokenId: string): Promise<AuthResponseDto> {
    const storedToken = await this.prisma.client.refreshToken.findUnique({
      where: { id: tokenId },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedException({
        errorCode: ERROR_CODES.TOKEN_INVALID,
        message: 'Invalid refresh token',
      });
    }

    if (storedToken.revokedAt) {
      await this.prisma.client.refreshToken.updateMany({
        where: { userId: storedToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      this.logger.warn(
        `Refresh token reuse detected for user ${storedToken.userId}. All tokens revoked.`,
      );
      throw new UnauthorizedException({
        errorCode: ERROR_CODES.REFRESH_TOKEN_REVOKED,
        message: 'Refresh token has been revoked. Please login again.',
      });
    }

    if (storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException({
        errorCode: ERROR_CODES.REFRESH_TOKEN_EXPIRED,
        message: 'Refresh token has expired. Please login again.',
      });
    }

    if (storedToken.userId !== userId) {
      throw new UnauthorizedException({
        errorCode: ERROR_CODES.TOKEN_INVALID,
        message: 'Token does not belong to this user',
      });
    }

    await this.prisma.client.refreshToken.update({
      where: { id: tokenId },
      data: { revokedAt: new Date() },
    });

    const user = storedToken.user;
    const tokens = await this.generateTokens(user.id, user.email, user.name, user.role);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async logout(refreshToken: string): Promise<void> {
    try {
      const jwtSecret = this.configService.get<string>('JWT_SECRET');
      const secret =
        this.configService.get<string>('JWT_REFRESH_SECRET') || jwtSecret + '-refresh';
      const payload = this.jwtService.verify(refreshToken, { secret });

      if (payload.tokenId) {
        await this.prisma.client.refreshToken.update({
          where: { id: payload.tokenId },
          data: { revokedAt: new Date() },
        });
      }
    } catch {
      this.logger.debug('Failed to revoke refresh token during logout');
    }
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.client.user.findFirst({
      where: {
        email: dto.email.toLowerCase(),
        deletedAt: null,
      },
    });

    if (!user) {
      return {
        message: 'If an account with that email exists, a password reset link has been sent.',
      };
    }

    await this.prisma.client.passwordReset.updateMany({
      where: { email: user.email, usedAt: null },
      data: { usedAt: new Date() },
    });

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await this.prisma.client.passwordReset.create({
      data: { token, email: user.email, expiresAt },
    });

    // TODO: Send email with reset link containing the token
    this.logger.log(`Password reset token created for user ${user.email}: ${token}`);

    return {
      message: 'If an account with that email exists, a password reset link has been sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const resetRecord = await this.prisma.client.passwordReset.findUnique({
      where: { token: dto.token },
    });

    if (!resetRecord) {
      throw new BadRequestException({
        errorCode: ERROR_CODES.TOKEN_INVALID,
        message: 'Invalid or expired reset token',
      });
    }

    if (resetRecord.usedAt) {
      throw new BadRequestException({
        errorCode: ERROR_CODES.PASSWORD_RESET_USED,
        message: 'This reset token has already been used',
      });
    }

    if (resetRecord.expiresAt < new Date()) {
      throw new BadRequestException({
        errorCode: ERROR_CODES.PASSWORD_RESET_EXPIRED,
        message: 'This reset token has expired. Please request a new one.',
      });
    }

    const user = await this.prisma.client.user.findFirst({
      where: { email: resetRecord.email, deletedAt: null },
    });

    if (!user) {
      throw new BadRequestException({
        errorCode: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: 'User account not found',
      });
    }

    const hashedPassword = await hashValue(dto.newPassword);

    await this.prisma.client.$transaction([
      this.prisma.client.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          loginAttempts: 0,
          lockedUntil: null,
        },
      }),
      this.prisma.client.passwordReset.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.client.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    this.logger.log(`Password reset completed for user ${user.email}`);
    return { message: 'Password has been reset successfully. Please login with your new password.' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isCurrentPasswordValid = await compareHash(dto.currentPassword, user.password);

    if (!isCurrentPasswordValid) {
      throw new BadRequestException({
        errorCode: ERROR_CODES.INVALID_CREDENTIALS,
        message: 'Current password is incorrect',
      });
    }

    const hashedPassword = await hashValue(dto.newPassword);

    await this.prisma.client.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    this.logger.log(`Password changed for user ${user.email}`);
    return { message: 'Password has been changed successfully.' };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  private async generateTokens(
    userId: string,
    email: string,
    name: string,
    role: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const tokenId = uuidv4();

    const accessTokenExpiresIn =
      this.configService.get<string>('JWT_EXPIRES_IN') || '15m';
    const refreshTokenExpiresIn =
      this.configService.get<string>('REFRESH_TOKEN_EXPIRES_IN') || '7d';
    const jwtSecret = this.configService.get<string>('JWT_SECRET');
    const jwtRefreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') || jwtSecret + '-refresh';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { sub: userId, email, name, role },
        { secret: jwtSecret, expiresIn: accessTokenExpiresIn as any },
      ),
      this.jwtService.signAsync(
        { sub: userId, email, tokenId },
        { secret: jwtRefreshSecret, expiresIn: refreshTokenExpiresIn as any },
      ),
    ]);

    const refreshExpiresMs = this.parseExpiresIn(refreshTokenExpiresIn);

    await this.prisma.client.refreshToken.create({
      data: {
        id: tokenId,
        token: refreshToken,
        userId,
        expiresAt: new Date(Date.now() + refreshExpiresMs),
      },
    });

    return { accessToken, refreshToken };
  }

  private parseExpiresIn(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)(s|m|h|d)$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000;

    const value = parseInt(match[1], 10);
    switch (match[2]) {
      case 's': return value * 1000;
      case 'm': return value * 60 * 1000;
      case 'h': return value * 60 * 60 * 1000;
      case 'd': return value * 24 * 60 * 60 * 1000;
      default: return 7 * 24 * 60 * 60 * 1000;
    }
  }
}
