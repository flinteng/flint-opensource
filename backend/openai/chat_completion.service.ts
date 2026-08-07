import { ProcessTraced } from '@backend/common/bull';
import { InjectQueue, OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger, NotFoundException } from '@nestjs/common';
import { ChatCompletionToken } from '@shared/completions';
import { UserToken } from '@shared/types';
import { Job, Queue } from 'bull';
import { ChatCompletionMessageParam } from 'openai/resources';

import { ChatCompletion } from './chat_completion.entity';
import { OpenaiService } from './openai.service';

export const ChatCompletionQueueName = 'ChatCompletion';
interface IJobData {
  chatCompletionToken: ChatCompletion['token'];
}
@Processor(ChatCompletionQueueName)
export class ChatCompletionService {
  private readonly logger = new Logger(ChatCompletion.name);

  constructor(
    @InjectQueue(ChatCompletionQueueName)
    private readonly queue: Queue<IJobData>,
    private readonly openaiService: OpenaiService,
  ) {}

  @ProcessTraced()
  async process(job: Job<IJobData>) {
    await this.openaiService.executeChatCompletion(
      job.data.chatCompletionToken,
    );
  }

  @OnQueueFailed()
  handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
  }

  async runInJob(
    completion: Pick<
      ChatCompletion,
      'userToken' | 'organizationToken' | 'type'
    >,
    messages: ChatCompletionMessageParam[],
    source?: any,
    model?: string,
    temperature?: number,
  ) {
    const chatCompletion = await this.openaiService.createChatCompletion(
      completion,
      messages,
      source,
      model,
      temperature,
    );
    await this.addJob({
      chatCompletionToken: chatCompletion.token,
    });
    return chatCompletion;
  }

  async runImmediately(
    completion: Pick<
      ChatCompletion,
      'userToken' | 'organizationToken' | 'type'
    >,
    messages: ChatCompletionMessageParam[],
    source?: any,
    model?: string,
    temperature?: number,
  ) {
    const { token } = await this.openaiService.createChatCompletion(
      completion,
      messages,
      source,
      model,
      temperature,
    );
    await this.openaiService.executeChatCompletion(token);
    return await this.openaiService.getChatCompletion(token);
  }

  async get(token: ChatCompletionToken, userToken: UserToken) {
    const completion = await this.openaiService.getChatCompletion(token);
    if (!completion || completion.userToken !== userToken) {
      throw new NotFoundException();
    }

    return completion;
  }

  private addJob(data: IJobData) {
    return this.queue.add(data);
  }
}
