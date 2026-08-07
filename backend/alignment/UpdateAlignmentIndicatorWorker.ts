import { ProcessTraced } from '@backend/common/bull';
import { FeaturesService } from '@backend/features/features.service';
import {
  UpdateAlignmentIndicatorJobData,
  UpdateAlignmentIndicatorQueueName,
} from '@backend/job_queues/UpdateAlignmentIndicatorScheduler';
import { UsersService } from '@backend/users/users.service';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { DEFAULT_JOURNAL_THRESHOLD_DAYS } from '@shared/alignment';
import { Feature } from '@shared/features';
import { Job } from 'bull';

import { AlignmentService } from './alignment.service';
import { AlignmentEnrollmentService } from './alignment_enrollment.service';

@Processor(UpdateAlignmentIndicatorQueueName)
export class UpdateAlignmentIndicatorWorker {
  private readonly logger = new Logger(UpdateAlignmentIndicatorWorker.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly alignmentService: AlignmentService,
    private readonly featuresService: FeaturesService,
    private readonly alignmentEnrollmentService: AlignmentEnrollmentService,
  ) {}

  @ProcessTraced()
  async process(job: Job<UpdateAlignmentIndicatorJobData>) {
    this.logger.log(`Processing job: ${JSON.stringify(job.data)}`);
    const { userToken, organizationToken } = job.data;

    const alignmentEnabled = await this.featuresService.booleanValue(
      Feature.ENABLE_ALIGNMENT_INDICATORS,
      organizationToken,
    );
    if (!alignmentEnabled) {
      return;
    }

    const isEnrolled = await this.alignmentEnrollmentService.isEnrolled(
      organizationToken,
      userToken,
    );
    if (!isEnrolled) {
      return;
    }
    const user = await this.usersService.getOrganizationUser(
      userToken,
      organizationToken,
    );
    if (user.organization.oneOnOnesAlignmentEnabled) {
      await this.alignmentService.updateOneOnOneAlignmentIndicator(user);
    }
    if (user.organization.journalAlignmentEnabled) {
      await this.alignmentService.updateJournalAlignmentIndicator(
        user,
        user.organization.journalAlignmentThreshold ??
          DEFAULT_JOURNAL_THRESHOLD_DAYS,
      );
    }
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
  }
}
