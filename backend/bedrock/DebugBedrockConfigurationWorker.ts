import { ProcessTraced } from '@backend/common/bull';
import {
  DebugBedrockConfigurationJobData,
  DebugBedrockConfigurationQueueName,
} from '@backend/job_queues/DebugBedrockConfigurationScheduler';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { formatLongDate } from '@shared/formatLongDate';
import { Job } from 'bull';

import { BedrockService } from './bedrock.service';
import { BedrockConfigurationService } from './configuration/bedrock-configuration.service';

@Processor(DebugBedrockConfigurationQueueName)
export class DebugBedrockConfigurationWorker {
  private readonly logger = new Logger(DebugBedrockConfigurationWorker.name);

  constructor(
    private readonly bedrockService: BedrockService,
    private readonly bedrockConfigurationService: BedrockConfigurationService,
  ) {}

  @ProcessTraced()
  async process(job: Job<DebugBedrockConfigurationJobData>) {
    const {
      organizationToken,
      startDate: startDateStr,
      endDate: endDateStr,
    } = job.data;

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    this.logger.log(
      `Creating debug report for ${organizationToken} from ${formatLongDate(
        startDate,
        true,
      )} to ${formatLongDate(endDate, true)}`,
    );

    const report = await this.bedrockService.createDebugReport(
      organizationToken,
      startDate,
      endDate,
    );

    await this.bedrockConfigurationService.saveBedrockDebugReport(
      report,
      organizationToken,
      startDate,
      endDate,
    );
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    this.logger.error(error.stack);
  }
}
