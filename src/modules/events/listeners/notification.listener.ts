import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationsService } from '../../notifications/notifications.service.js';
import { UserRegisteredEvent, PostPublishedEvent } from '../event-types.js';

@Injectable()
export class NotificationListener {
  private readonly logger = new Logger(NotificationListener.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @OnEvent('user.registered', { async: true })
  async handleUserRegistered(event: UserRegisteredEvent): Promise<void> {
    this.logger.log(`Handling user.registered event for ${event.email}`);

    await this.notificationsService.create({
      userId: event.userId,
      type: 'SUCCESS',
      title: 'Welcome!',
      body: `Welcome to the platform, ${event.name}! Your account has been created successfully.`,
      data: { action: 'welcome' },
    });
  }

  @OnEvent('post.published', { async: true })
  async handlePostPublished(event: PostPublishedEvent): Promise<void> {
    this.logger.log(`Handling post.published event for post ${event.postId}`);

    await this.notificationsService.create({
      userId: event.authorId,
      type: 'INFO',
      title: 'Post Published',
      body: `Your post "${event.title}" has been published and is now live.`,
      data: { action: 'post_published', postId: event.postId },
    });
  }
}
