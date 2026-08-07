import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { FeaturesService } from '@backend/features/features.service';
import { ImpactEntryNotifications } from '@backend/impacts/impact_entry.notifications';
import { SuggestEntrySlackController } from '@backend/impacts/suggest_entry.slack';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { internalMetaLinks } from '@backend/slack/internalMetaLinks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Body,
  Controller,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IFeatureOverride } from '@shared/features';
import {
  OrganizationToken,
  UserRole,
  UserToken,
  isOrganizationToken,
} from '@shared/types';

@Controller('internal')
@UseGuards(RolesGuard)
@Roles(UserRole.SUPER)
export class InternalController {
  constructor(
    private readonly impactEntryNotifications: ImpactEntryNotifications,
    private readonly usersService: UsersService,
    private readonly featuresService: FeaturesService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly organizationsService: OrganizationsService,
    private readonly suggestEntrySlackController: SuggestEntrySlackController,
  ) {}

  @Post('notifications/users/:userToken/sendCreateReminder')
  async sendCreateReminder(@Param('userToken') userToken: UserToken) {
    const user = await this.usersService.getByToken(userToken);
    return await this.impactEntryNotifications.sendCreateReminder(user);
  }

  @Post('notifications/users/:userToken/sendSuggestEntry')
  async sendSuggestEntry(@Param('userToken') userToken: UserToken) {
    const user = await this.usersService.getByToken(userToken);
    return await this.suggestEntrySlackController.sendNotification(user);
  }

  @Roles(UserRole.SUPER, UserRole.OPERATIONS)
  @Patch('organization/:organizationToken/features')
  async updateOrganizationFeatures(
    @Param('organizationToken') organizationToken?: OrganizationToken,
    @Body('overrides') overrides?: IFeatureOverride[],
  ) {
    if (!organizationToken || !isOrganizationToken(organizationToken)) {
      throw new BadRequestException('invalid organization token');
    }
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    const { newOverrides, unsetOverrides } =
      await this.featuresService.updateOverrides(organizationToken, overrides);

    const notificationLines: string[] = [
      `🚨 Updated feature flags for ${internalMetaLinks({
        organization,
      })}:`,
    ];
    if (newOverrides?.length > 0) {
      const newOverridesDescription = newOverrides
        .map(
          (override) => `• Set ${override.feature} = ${override.booleanValue}`,
        )
        .join('\n');
      notificationLines.push(newOverridesDescription);
    }
    if (unsetOverrides?.length > 0) {
      const unsetOverridesDescription = unsetOverrides
        .map((override) => override.feature)
        .join(', ');
      notificationLines.push(`• Unset ${unsetOverridesDescription}`);
    }
    await this.slackNotificationsService.sendInternalNotification(
      notificationLines.join('\n'),
    );
  }
}
