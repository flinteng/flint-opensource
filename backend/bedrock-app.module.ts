import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import pino from 'pino';

import { BedrockModule } from './bedrock/bedrock.module';
import { config } from './config';
import { DeactivationModule } from './deactivation/deactivation.module';
import { ErrorsModule } from './errors/errors.module';
import { FeaturesModule } from './features/features.module';
import { JobQueuesModule } from './job_queues/job_queues.module';
import { connectionOptions } from './typeorm.config';

/*
WARNING: DO NOT IMPORT `SchedulerModule`.

If we import `SchedulerModule` then `SchedulerService` will remove all existing scheduled jobs 
in redis and then try to reschedule `@ScheduledJob`s, but not all modules that
include `@ScheduledJob`s are imported in `BedrockAppModule`, which means some jobs
will not run anymore.
*/
@Module({
  imports: [
    config.nodeEnv === 'production' || config.nodeEnv === 'staging'
      ? LoggerModule.forRoot({
          pinoHttp: {
            logger: pino({
              redact: ['req.headers.authorization', 'req.headers.cookie'], // redact authorization and cookie from request headers
            }),
          },
        })
      : null,
    ErrorsModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    TypeOrmModule.forRoot({
      ...connectionOptions,
      extra: { idleTimeoutMillis: 60000 },
      migrationsRun: config.nodeEnv !== 'testing',
    }),
    config.nodeEnv !== 'testing'
      ? BullModule.forRoot({
          redis: {
            host: process.env.REDIS_HOST,
            port: 6379,
          },
        })
      : null,
    FeaturesModule,
    ScheduleModule.forRoot(),
    DeactivationModule.disabled(),
    BedrockModule,
    JobQueuesModule,
  ].filter((i) => !!i),
  controllers: [],
})
export class BedrockAppModule {}
