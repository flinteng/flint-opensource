import { AbstractScheduler } from '@backend/job_queues/AbstractScheduler';
import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import {
  BedrockBatchToken,
  BedrockMechanism,
  BedrockReportSendMode,
  BedrockRunToken,
} from '@shared/bedrock';
import { OrganizationToken } from '@shared/types';
import { Queue } from 'bull';

export interface SendBedrockReportJobData {
  organizationToken: OrganizationToken;
  batchToken: BedrockBatchToken;
  runTokens?: BedrockRunToken[];
  mechanisms: BedrockMechanism[];
  sendMode: BedrockReportSendMode;
}
export const SendBedrockReportQueueName = 'SendBedrockReport';

@Injectable()
export class SendBedrockReportScheduler extends AbstractScheduler<SendBedrockReportJobData> {
  constructor(
    @InjectQueue(SendBedrockReportQueueName)
    queue: Queue<SendBedrockReportJobData>,
  ) {
    super(queue);
  }
}
