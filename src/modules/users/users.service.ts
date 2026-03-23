import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { paginateWithOffset } from '../../database/pagination.helper.js';
import { hashValue } from '../../common/utils/index.js';
import { ERROR_CODES } from '../../common/constants/index.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';
import type { UserQueryDto } from './dto/user-query.dto.js';
import { UserEntity } from './entities/user.entity.js';

const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto): Promise<UserEntity> {
    const existing = await this.prisma.client.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existing) {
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
        role: dto.role,
      },
      select: USER_SELECT,
    });

    return new UserEntity(user);
  }

  async findAll(query: UserQueryDto) {
    const where: Prisma.UserWhereInput = {};

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.role) {
      where.role = query.role;
    }

    const result = await paginateWithOffset(
      this.prisma.client.user as any,
      where,
      query.page,
      query.perPage,
      {
        orderBy: { createdAt: 'desc' },
        select: USER_SELECT,
      },
    );

    return {
      data: result.data.map((user: any) => new UserEntity(user)),
      meta: result.meta,
    };
  }

  async findOne(id: string): Promise<UserEntity> {
    const user = await this.prisma.client.user.findUnique({
      where: { id },
      select: USER_SELECT,
    });

    if (!user) {
      throw new NotFoundException({
        errorCode: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: 'User not found',
      });
    }

    return new UserEntity(user);
  }

  async findByEmail(email: string) {
    return this.prisma.client.user.findFirst({
      where: {
        email: email.toLowerCase(),
        deletedAt: null,
      },
    });
  }

  async update(id: string, dto: UpdateUserDto): Promise<UserEntity> {
    await this.findOne(id);

    const user = await this.prisma.client.user.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.role !== undefined && { role: dto.role }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
      select: USER_SELECT,
    });

    return new UserEntity(user);
  }

  async remove(id: string): Promise<UserEntity> {
    await this.findOne(id);

    const user = await this.prisma.client.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
      select: USER_SELECT,
    });

    this.logger.log(`User soft-deleted: ${user.email}`);
    return new UserEntity(user);
  }

  async updatePassword(id: string, newPassword: string): Promise<void> {
    const hashedPassword = await hashValue(newPassword);
    await this.prisma.client.user.update({
      where: { id },
      data: { password: hashedPassword },
    });
  }
}
