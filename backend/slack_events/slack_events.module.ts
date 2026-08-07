import { SlackModule } from '@backend/slack/slack.module';
import { Module } from '@nestjs/common';

import { SlackEventsController } from './slack_events.controller';

@Module({
  imports: [SlackModule],
  controllers: [SlackEventsController],
})
export class SlackEventsModule {}
