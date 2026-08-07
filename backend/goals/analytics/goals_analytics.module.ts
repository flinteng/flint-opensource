import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Goal } from '../goal.entity';
import { GoalsAnalyticsService } from './goals_analytics.service';

@Module({
  imports: [TypeOrmModule.forFeature([Goal])],
  providers: [GoalsAnalyticsService],
  exports: [GoalsAnalyticsService],
  controllers: [],
})
export class GoalsAnalyticsModule {}
