import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Impact } from '../impact.entity';
import { ImpactAnalyticsService } from './impact_analytics.service';

@Module({
  imports: [TypeOrmModule.forFeature([Impact])],
  providers: [ImpactAnalyticsService],
  exports: [ImpactAnalyticsService],
  controllers: [],
})
export class ImpactAnalyticsModule {}
