import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JiraAccess } from '../jira-access.entity';
import { JiraClient } from './JiraClient';

@Module({
  imports: [
    HttpModule.register({
      timeout: 5000,
    }),
    TypeOrmModule.forFeature([JiraAccess]),
  ],
  providers: [JiraClient],
  exports: [JiraClient],
})
export class JiraClientModule {}
