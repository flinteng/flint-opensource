import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OneOnOneRelationship } from '../one-on-one-relationship.entity';
import { OneOnOne } from '../one-on-one.entity';
import { OneOnOneAnalyticsService } from './one-on-one-analytics.service';

@Module({
  imports: [TypeOrmModule.forFeature([OneOnOne, OneOnOneRelationship])],
  providers: [OneOnOneAnalyticsService],
  exports: [OneOnOneAnalyticsService],
  controllers: [],
})
export class OneOnOneAnalyticsModule {}
