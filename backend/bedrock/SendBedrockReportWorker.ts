import { ProcessTraced } from '@backend/common/bull';
import {
  SendBedrockReportJobData,
  SendBedrockReportQueueName,
} from '@backend/job_queues/SendBedrockReportScheduler';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { BedrockReportSendMode, BedrockRunToken } from '@shared/bedrock';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { Job } from 'bull';

import {
  BedrockConfigurationService,
  BedrockSendResult,
} from './configuration/bedrock-configuration.service';
import { isPrepared, isSent } from './isPrepared';
import { BedrockReportSender } from './reports/BedrockReportSender';

@Processor(SendBedrockReportQueueName)
export class SendBedrockReportWorker {
  private readonly logger = new Logger(SendBedrockReportWorker.name);

  constructor(
    private readonly bedrockConfigurationService: BedrockConfigurationService,
    private readonly bedrockReportSender: BedrockReportSender,
  ) {}

  @ProcessTraced()
  async process(job: Job<SendBedrockReportJobData>) {
    const { organizationToken, batchToken, runTokens, mechanisms, sendMode } =
      job.data;

    const runs = await this.bedrockConfigurationService.getRunsByBatch(
      organizationToken,
      batchToken,
      runTokens,
    );

    const updates: Record<BedrockRunToken, BedrockSendResult> = {};

    for (const run of runs) {
      updates[run.token] = {};
      for (const mechanism of mechanisms) {
        if (
          !isPrepared(run, mechanism) ||
          (sendMode === BedrockReportSendMode.ONCE && isSent(run, mechanism))
        ) {
          continue;
        }
        await this.bedrockReportSender.sendPrepared(run, mechanism);
        switch (mechanism) {
          case 'journal':
            updates[run.token].journalSentAt = new Date();
            break;
          case 'dm':
            updates[run.token].blocksSentAt = new Date();
            break;
          default:
            exhaustiveCheck(mechanism);
        }
      }
    }
    await this.bedrockConfigurationService.updateRunSends(
      organizationToken,
      updates,
    );
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    this.logger.error(error.stack);
  }
}
