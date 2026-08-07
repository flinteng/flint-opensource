import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { INotification } from '@shared/notitifications';
import { CUSTOMER_USER_ROLES, UserRole } from '@shared/types';

import { EmailService } from './email.service';

@Controller('email')
@UseGuards(RolesGuard)
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Post('notifications/:notificationToken/resend')
  @Roles(UserRole.SUPER)
  resendNotification(
    @Param('notificationToken') notificationToken: INotification['token'],
  ) {
    return this.emailService.resendNotification(notificationToken);
  }

  @Get('preview')
  @Roles(...CUSTOMER_USER_ROLES)
  showEmailPreview() {
    return this.emailService.formatTransactionalEmail({
      subject: 'Amazing test email',
      title: 'Dear Evan Hansen',
      message: "Today is going to be a great day, and here's why...",
      buttonText: 'Click me',
      buttonLink: 'https://flint.cc',
    });
  }
}
