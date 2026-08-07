import { FeedbackModule } from '@backend/feedback/feedback.module';
import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OneOnOneAnalyticsModule } from '@backend/one-on-one/analytics/one-on-one-analytics.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { TeamModule } from '../team.module';
import { TeamSummaryController } from './team_summary.controller';
import { TeamSummaryService } from './team_summary.service';

@Module({
  imports: [
    ImpactsModule,
    TeamModule,
    UsersModule,
    FeedbackModule,
    OneOnOneAnalyticsModule,
  ],
  controllers: [TeamSummaryController],
  providers: [TeamSummaryService],
  exports: [TeamSummaryService],
})
export class TeamSummaryModule {}
