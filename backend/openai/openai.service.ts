import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import OpenAI from 'openai';
import {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessageParam,
} from 'openai/resources';
import { Repository } from 'typeorm';

import { ChatCompletion } from './chat_completion.entity';

@Injectable()
export class OpenaiService {
  private readonly logger = new Logger(OpenaiService.name);
  private openai: OpenAI;

  constructor(
    @InjectRepository(ChatCompletion)
    private readonly chatCompletions: Repository<ChatCompletion>,
  ) {}

  onModuleInit() {
    this.openai = new OpenAI({
      organization: 'org-0YYU1KTuCiZsyalpKD8r9uoQ',
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async createChatCompletion(
    completion: Pick<
      ChatCompletion,
      'userToken' | 'organizationToken' | 'type'
    >,
    messages: ChatCompletionMessageParam[],
    source?: any,
    model = 'gpt-4',
    temperature = 0.2,
  ) {
    const chatCompletionToken = ChatCompletion.generateToken();
    await this.chatCompletions.insert({
      ...completion,
      token: chatCompletionToken,
      prompt: JSON.stringify({
        messages,
        model,
        temperature,
      }),
      source: source ? JSON.stringify(source) : undefined,
    });
    return await this.getChatCompletion(chatCompletionToken);
  }

  getChatCompletion(chatCompletionToken: ChatCompletion['token']) {
    return this.chatCompletions.findOneBy({
      token: chatCompletionToken,
    });
  }

  async executeChatCompletion(chatCompletionToken: ChatCompletion['token']) {
    this.logger.log(`Executing chat completion: ${chatCompletionToken}`);
    const chatCompletion = await this.getChatCompletion(chatCompletionToken);
    const prompt: ChatCompletionCreateParamsNonStreaming = JSON.parse(
      chatCompletion.prompt,
    );
    try {
      const completion = await this.openai.chat.completions.create(prompt);
      chatCompletion.response = completion.choices[0].message.content;
      chatCompletion.responseDate = new Date();
      await this.chatCompletions.save(chatCompletion);
    } catch (error) {
      this.logger.error(`Chat completion error:`);
      this.logger.error(error.message, error.stack);
      chatCompletion.error = error.message;
      chatCompletion.responseDate = new Date();
      await this.chatCompletions.save(chatCompletion);
      throw error;
    }
  }
}
