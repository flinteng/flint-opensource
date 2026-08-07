import { JobQueuesModule } from '@backend/job_queues/job_queues.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { LoginToken } from './login_token.entity';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
  imports: [TypeOrmModule.forFeature([LoginToken]), JobQueuesModule],
})
export class UsersModule {}
