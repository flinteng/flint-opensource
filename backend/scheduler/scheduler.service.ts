// eslint-disable-next-line @typescript-eslint/no-restricted-imports
import Bugsnag from '@bugsnag/js';
import { InjectQueue } from '@nestjs/bull';
import { Injectable, Logger } from '@nestjs/common';
import Bull, { Queue } from 'bull';

export const SchedulerQueueName = 'Scheduler';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    @InjectQueue(SchedulerQueueName)
    private readonly schedulerQueue: Queue,
  ) {}

  async removeExistingSchedules() {
    this.logger.log('Removing existing scheduled jobs...');
    const existingJobs = await this.schedulerQueue.getJobs(['delayed']);
    for (const job of existingJobs) {
      if (job) {
        this.logger.log(`Removing job: ${job.id}`);
        await job.remove();
      } else {
        this.logger.log('Skipping already removed job');
      }
    }
    const existingRepeatableJobs =
      await this.schedulerQueue.getRepeatableJobs();
    for (const job of existingRepeatableJobs) {
      this.logger.log(`Removing repeatable job: ${job.key}`);
      await this.schedulerQueue.removeRepeatableByKey(job.key);
    }
  }

  scheduleJob(
    jobName: string,
    repeat: Bull.CronRepeatOptions,
    methodRef: () => Promise<void>,
    instance: object,
  ) {
    this.logger.log(`Scheduling ${jobName} with cron pattern '${repeat.cron}'`);
    this.schedulerQueue.add(jobName, {}, { repeat });
    this.schedulerQueue.process(
      jobName,
      this.wrapFunctionInTryCatchBlocks(jobName, methodRef, instance),
    );
  }

  private wrapFunctionInTryCatchBlocks(
    jobName: string,
    methodRef: () => Promise<void>,
    instance: object,
  ) {
    return async (...args: unknown[]) => {
      try {
        await methodRef.call(instance, ...args);
      } catch (error) {
        this.logger.error(error);
        Bugsnag.notify(error, (event) => {
          event.severity = 'error';
          event.addMetadata('job', { name: jobName });
        });
      }
    };
  }
}
