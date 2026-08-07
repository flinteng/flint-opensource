import { SlackModule } from '@backend/slack/slack.module';
import { Module } from '@nestjs/common';

import { SlackMessageLoader } from './SlackMessageLoader';

@Module({
  imports: [SlackModule],
  providers: [SlackMessageLoader],
  exports: [SlackMessageLoader],
  controllers: [],
})
export class BedrockMessagesModule {}
