import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OpenaiModule } from '@backend/openai/openai.module';
import { TeamModule } from '@backend/team/team.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PerformanceController } from './performance.controller';
import { PerformanceService } from './performance.service';
import {
  PerformanceSummary,
  PerformanceSummaryResponse,
} from './performance_summary.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([PerformanceSummary, PerformanceSummaryResponse]),
    UsersModule,
    ImpactsModule,
    OpenaiModule,
    TeamModule,
  ],
  providers: [PerformanceService],
  controllers: [PerformanceController],
})
export class PerformanceModule {}
