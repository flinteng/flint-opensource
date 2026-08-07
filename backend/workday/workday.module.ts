import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkdayInternalController } from './workday.internal.controller';
import { WorkdayService } from './workday.service';
import { WorkdayFakePayload } from './workday_fake_payload.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WorkdayFakePayload])],
  providers: [WorkdayService],
  exports: [WorkdayService],
  controllers: [WorkdayInternalController],
})
export class WorkdayModule {}
