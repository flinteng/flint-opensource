import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SurveyParticipant } from '../survey-participant.entity';
import { CheckinAnalyticsService } from './checkin_analytics.service';

@Module({
  imports: [TypeOrmModule.forFeature([SurveyParticipant])],
  providers: [CheckinAnalyticsService],
  exports: [CheckinAnalyticsService],
  controllers: [],
})
export class CheckinsAnalyticsModule {}
