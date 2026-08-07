import { FeaturesModule } from '@backend/features/features.module';
import { GroupsModule } from '@backend/groups/groups.module';
import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OneOnOnesModule } from '@backend/one-on-one/one-on-ones.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UpdateAlignmentIndicatorWorker } from './UpdateAlignmentIndicatorWorker';
import { AlignmentController } from './alignment.controller';
import { AlignmentService } from './alignment.service';
import { AlignmentConfiguration } from './alignment_configuration.entity';
import { AlignmentEnrollment } from './alignment_enrollment.entity';
import { AlignmentEnrollmentService } from './alignment_enrollment.service';
import { AlignmentIndicator } from './alignment_indicator.entity';
import { AlignmentSettingsModule } from './settings/alignment.settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AlignmentIndicator,
      AlignmentConfiguration,
      AlignmentEnrollment,
    ]),
    UsersModule,
    OrganizationsModule,
    FeaturesModule,
    forwardRef(() => OneOnOnesModule),
    ImpactsModule,
    GroupsModule,
    UserNotificationsModule,
    SlackNotificationsModule,
    AlignmentSettingsModule,
  ],
  providers: [
    AlignmentService,
    AlignmentEnrollmentService,
    UpdateAlignmentIndicatorWorker,
  ],
  exports: [AlignmentService, AlignmentEnrollmentService],
  controllers: [AlignmentController],
})
export class AlignmentModule {}
