import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  Sse,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  MessageEvent,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { Observable, filter, map } from 'rxjs';
import { NotificationsService } from './notifications.service.js';
import { NotificationQueryDto } from './dto/notification-query.dto.js';
import { NotificationResponseDto } from './dto/notification-response.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ApiPaginated } from '../../common/decorators/api-paginated.decorator.js';
import type { UserPayload } from '../../common/types/user-payload.type.js';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List notifications for current user' })
  @ApiPaginated(NotificationResponseDto)
  findAll(
    @CurrentUser() user: UserPayload,
    @Query() query: NotificationQueryDto,
  ) {
    return this.notificationsService.findAll(user.id, query);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      properties: { count: { type: 'number', example: 5 } },
    },
  })
  getUnreadCount(@CurrentUser() user: UserPayload) {
    return this.notificationsService.getUnreadCount(user.id);
  }

  @Sse('stream')
  @ApiOperation({ summary: 'SSE stream for real-time notifications' })
  stream(@CurrentUser() user: UserPayload): Observable<MessageEvent> {
    return this.notificationsService.notifications$.pipe(
      filter((event) => event.userId === user.id),
      map((event) => ({
        data: event.notification,
        type: 'notification',
      })),
    );
  }

  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: NotificationResponseDto })
  markAsRead(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserPayload,
  ) {
    return this.notificationsService.markAsRead(id, user.id);
  }

  @Patch('mark-all-read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      properties: { count: { type: 'number', example: 12 } },
    },
  })
  markAllAsRead(@CurrentUser() user: UserPayload) {
    return this.notificationsService.markAllAsRead(user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a notification' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: NotificationResponseDto })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserPayload,
  ) {
    return this.notificationsService.remove(id, user.id);
  }
}
