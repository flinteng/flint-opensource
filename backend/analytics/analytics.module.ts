import { AlignmentAnalyticsModule } from '@backend/alignment/analytics/alignment_analytics.module';
import { GoalsAnalyticsModule } from '@backend/goals/analytics/goals_analytics.module';
import { ImpactAnalyticsModule } from '@backend/impacts/analytics/impact_analytics.module';
import { OneOnOneAnalyticsModule } from '@backend/one-on-one/analytics/one-on-one-analytics.module';
import { CheckinsAnalyticsModule } from '@backend/surveys/analytics/checkin_analytics.module';
import { TeamModule } from '@backend/team/team.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

@Module({
  imports: [
    UsersModule,
    TeamModule,
    AlignmentAnalyticsModule,
    GoalsAnalyticsModule,
    ImpactAnalyticsModule,
    OneOnOneAnalyticsModule,
    CheckinsAnalyticsModule,
  ],
  providers: [AnalyticsService],
  exports: [],
  controllers: [AnalyticsController],
})
export class AnalyticsModule {}
