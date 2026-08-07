import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ChatCompletion } from './chat_completion.entity';
import {
  ChatCompletionQueueName,
  ChatCompletionService,
} from './chat_completion.service';
import { OpenaiService } from './openai.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatCompletion]),
    BullModule.registerQueue({
      name: ChatCompletionQueueName,
    }),
  ],
  providers: [OpenaiService, ChatCompletionService],
  exports: [OpenaiService, ChatCompletionService],
})
export class OpenaiModule {}
