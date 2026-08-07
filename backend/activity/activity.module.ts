import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ActivityService } from './activity.service';
import { ActivityEvent } from './activity_event.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([ActivityEvent])],
  exports: [ActivityService],
  providers: [ActivityService],
})
export class ActivityModule {}
