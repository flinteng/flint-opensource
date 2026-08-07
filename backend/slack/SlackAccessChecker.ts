import { DEFAULT_TIMEZONE } from '@backend/common/scheduling';
import { FeaturesService } from '@backend/features/features.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { ScheduledJob } from '@backend/scheduler/ScheduledJob';
import { Inject, Injectable, Logger, forwardRef } from '@nestjs/common';
import { Feature } from '@shared/features';
import { IOrganization, OrganizationToken } from '@shared/types';
import { IsNull, Not } from 'typeorm';

import { SlackNotificationsService } from './notifications/slack_notifications.service';
import { SlackAccessService } from './slack_access.service';

const ACCOUNT_INACTIVE = 'account_inactive';
@Injectable()
export class SlackAccessChecker {
  private readonly logger = new Logger(SlackAccessChecker.name);
  private readonly failedChecks = new Set<OrganizationToken>();

  constructor(
    private readonly organizationsService: OrganizationsService,
    private readonly featuresService: FeaturesService,
    private readonly slackAccessService: SlackAccessService,
    @Inject(forwardRef(() => SlackNotificationsService))
    private readonly slackNotificationService: SlackNotificationsService,
  ) {}

  @ScheduledJob({
    cron: '*/60 * * * *',
    tz: DEFAULT_TIMEZONE,
  })
  async verifyAccess() {
    const allOrgs = await this.organizationsService.find({
      where: {
        activationDate: Not(IsNull()),
        sandboxMode: false,
      },
    });
    const orgsToCheck: IOrganization[] = [];
    for (const org of allOrgs) {
      if (this.failedChecks.has(org.token)) {
        continue;
      }

      const skipped = await this.featuresService.booleanValue(
        Feature.SKIP_VALIDATE_SLACK_ACCESS,
        org.token,
      );
      if (skipped) {
        continue;
      }

      orgsToCheck.push(org);
    }

    for (const org of orgsToCheck) {
      const { ok, error } = await this.slackAccessService.testAccess(org.token);
      if (ok) {
        continue;
      }
      if (error?.includes(ACCOUNT_INACTIVE)) {
        await this.notifySlackAccessError(org, error);
      }
    }
  }

  async handleSlackFailure(organizationToken: OrganizationToken, error: Error) {
    if (!error.message?.includes(ACCOUNT_INACTIVE)) {
      return;
    }
    if (this.failedChecks.has(organizationToken)) {
      return;
    }

    const skipped = await this.featuresService.booleanValue(
      Feature.SKIP_VALIDATE_SLACK_ACCESS,
      organizationToken,
    );
    if (skipped) {
      return;
    }

    const org = await this.organizationsService.getByToken(organizationToken);
    await this.notifySlackAccessError(org, error);
  }

  private async notifySlackAccessError(org: IOrganization, error: Error) {
    await this.slackNotificationService.sendInternalNotification(
      `🚨 \`${org.name}\` (\`${org.token}\`) failed slack access check\n\`\`\`\n${error}\n\`\`\``,
    );
    await this.logger.error(error, error.stack);
    this.failedChecks.add(org.token);
  }
}
