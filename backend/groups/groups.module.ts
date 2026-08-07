import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Group } from './group.entity';
import { GroupsService } from './groups.service';

@Module({
  providers: [GroupsService],
  exports: [GroupsService],
  imports: [TypeOrmModule.forFeature([Group]), UsersModule],
})
export class GroupsModule {}
