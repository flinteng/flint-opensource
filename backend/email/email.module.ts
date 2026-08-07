import { NotificationsModule } from '@backend/notifications/notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { EmailController } from './email.controller';
import { EmailService } from './email.service';

@Module({
  imports: [UsersModule, NotificationsModule],
  providers: [EmailService],
  exports: [EmailService],
  controllers: [EmailController],
})
export class EmailModule {}
