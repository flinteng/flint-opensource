import { EventsModule } from '@backend/events/events.module';
import { SlackModule } from '@backend/slack/slack.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';

import { InteractionsHandler } from './InteractionsHandler';
import { CommandHandler } from './commands/CommandHandler';
import { SlackInteractionsController } from './slack_interactions.controller';

@Module({
  imports: [DiscoveryModule, EventsModule, SlackModule, UsersModule],
  controllers: [SlackInteractionsController],
  providers: [InteractionsHandler, CommandHandler],
})
export class SlackInteractionsModule {}
