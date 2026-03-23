import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { Subject } from 'rxjs';
import { PrismaService } from '../../database/prisma.service.js';
import { paginateWithOffset, type PaginatedResult } from '../../database/pagination.helper.js';
import { CreateNotificationDto } from './dto/create-notification.dto.js';
import { NotificationQueryDto } from './dto/notification-query.dto.js';
import type { Notification, Prisma } from '@prisma/client';

export interface SseNotification {
  userId: string;
  notification: Notification;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  readonly notifications$ = new Subject<SseNotification>();

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateNotificationDto): Promise<Notification> {
    const notification = await this.prisma.client.notification.create({
      data: {
        userId: dto.userId,
        type: dto.type,
        title: dto.title,
        body: dto.body,
        data: dto.data ?? undefined,
      },
    });

    this.notifications$.next({ userId: dto.userId, notification });
    this.logger.debug(`Notification created for user ${dto.userId}: ${dto.title}`);
    return notification;
  }

  async findAll(
    userId: string,
    query: NotificationQueryDto,
  ): Promise<PaginatedResult<Notification>> {
    const where: Prisma.NotificationWhereInput = { userId };

    if (query.read !== undefined) {
      where.readAt = query.read ? { not: null } : null;
    }

    if (query.type) {
      where.type = query.type;
    }

    return paginateWithOffset<Notification>(
      this.prisma.client.notification as any,
      where,
      query.page,
      query.perPage,
      { orderBy: { createdAt: 'desc' } },
    );
  }

  async getUnreadCount(userId: string): Promise<{ count: number }> {
    const count = await this.prisma.client.notification.count({
      where: { userId, readAt: null },
    });
    return { count };
  }

  async markAsRead(id: string, userId: string): Promise<Notification> {
    const notification = await this.prisma.client.notification.findFirst({
      where: { id, userId },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID "${id}" not found`);
    }

    if (notification.readAt) return notification;

    return this.prisma.client.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string): Promise<{ count: number }> {
    const result = await this.prisma.client.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });

    this.logger.log(`Marked ${result.count} notifications as read for user ${userId}`);
    return { count: result.count };
  }

  async remove(id: string, userId: string): Promise<Notification> {
    const notification = await this.prisma.client.notification.findFirst({
      where: { id, userId },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID "${id}" not found`);
    }

    return this.prisma.client.notification.delete({ where: { id } });
  }
}
