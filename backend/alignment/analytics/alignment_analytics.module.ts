import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AlignmentModule } from '../alignment.module';
import { AlignmentIndicator } from '../alignment_indicator.entity';
import { AlignmentSettingsModule } from '../settings/alignment.settings.module';
import { AlignmentAnalyticsService } from './alignment_analytics.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([AlignmentIndicator]),
    AlignmentModule,
    AlignmentSettingsModule,
  ],
  providers: [AlignmentAnalyticsService],
  exports: [AlignmentAnalyticsService],
  controllers: [],
})
export class AlignmentAnalyticsModule {}
