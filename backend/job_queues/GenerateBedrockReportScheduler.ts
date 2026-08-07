import { AbstractScheduler } from '@backend/job_queues/AbstractScheduler';
import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import {
  BedrockMechanism,
  BedrockReportType,
  BedrockRunOpts,
  BedrockRunToken,
} from '@shared/bedrock';
import { OrganizationToken, UserToken } from '@shared/types';
import { Queue } from 'bull';

export interface GenerateBedrockReportJobData extends BedrockRunOpts {
  organizationToken: OrganizationToken;
  oldest: string;
  latest: string;
  /** When specified only generates a report for enrolled users who match the provided `targetUserTokens`. Can not be used with `runTokens` */
  targetUserTokens?: UserToken[];
  /** When specified generates a report for the given run. Can not be used with `targetUserTokens` */
  runTokens?: BedrockRunToken[];
  /**
   * Whether to create journal entries with the results or directly message (DM) the user with the report.
   */
  mechanisms: BedrockMechanism[];
  type: BedrockReportType;
}
export const GenerateBedrockReportQueueName = 'GenerateBedrockReport';

@Injectable()
export class GenerateBedrockReportScheduler extends AbstractScheduler<GenerateBedrockReportJobData> {
  constructor(
    @InjectQueue(GenerateBedrockReportQueueName)
    queue: Queue<GenerateBedrockReportJobData>,
  ) {
    super(queue);
  }
}
