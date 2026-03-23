import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { NotificationListener } from './listeners/notification.listener.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
  imports: [
    EventEmitterModule.forRoot({
      wildcard: true,
      delimiter: '.',
      newListener: false,
      removeListener: false,
      maxListeners: 20,
      verboseMemoryLeak: true,
      ignoreErrors: false,
    }),
    NotificationsModule,
  ],
  providers: [NotificationListener],
})
export class EventsModule {}
