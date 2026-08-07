import { FeedbackModule } from '@backend/feedback/feedback.module';
import { ImpactsModule } from '@backend/impacts/impacts.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { OnaController } from './ona.controller';
import { OnaService } from './ona.service';

@Module({
  controllers: [OnaController],
  providers: [OnaService],
  imports: [FeedbackModule, ImpactsModule, UsersModule],
})
export class OnaModule {}
