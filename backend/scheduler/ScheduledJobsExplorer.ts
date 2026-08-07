/* eslint-disable @typescript-eslint/ban-types */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { InstanceWrapper } from '@nestjs/core/injector/instance-wrapper';
import Bull from 'bull';

import { SCHEDULED_JOB_REPEAT_JOB_OPTIONS } from './ScheduledJob';
import { SchedulerService } from './scheduler.service';

@Injectable()
export class ScheduledJobsExplorer implements OnModuleInit {
  private readonly logger = new Logger('Scheduler');

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly metadataScanner: MetadataScanner,
    private readonly reflector: Reflector,
    private readonly schedulerService: SchedulerService,
  ) {}

  async onModuleInit() {
    await this.schedulerService.removeExistingSchedules();
    this.explore();
  }

  explore() {
    const instanceWrappers: InstanceWrapper[] = [
      ...this.discoveryService.getControllers(),
      ...this.discoveryService.getProviders(),
    ];
    instanceWrappers.forEach((wrapper: InstanceWrapper) => {
      const { instance, name } = wrapper;

      if (!instance || !Object.getPrototypeOf(instance)) {
        return;
      }

      this.metadataScanner.scanFromPrototype(
        instance,
        Object.getPrototypeOf(instance),
        (methodName: string) => {
          // do not support non-static providers
          if (!wrapper.isDependencyTreeStatic()) {
            return;
          }
          this.createScheduleIfNeeded(name, instance, methodName);
        },
      );
    });
  }

  createScheduleIfNeeded(
    instanceName: string,
    instance: Record<string, () => Promise<void>>,
    methodName: string,
  ) {
    const methodRef = instance[methodName];
    const repeatOptions = this.getRepeatOptions(methodRef);
    if (repeatOptions) {
      this.schedulerService.scheduleJob(
        `${instanceName}:${methodName}`,
        repeatOptions,
        methodRef,
        instance,
      );
    }
  }

  private getRepeatOptions(
    target: Function,
  ): Bull.CronRepeatOptions | undefined {
    return this.getMetadata(SCHEDULED_JOB_REPEAT_JOB_OPTIONS, target);
  }

  private getMetadata<T>(key: string, target: Function): T | undefined {
    const isObject =
      typeof target === 'object'
        ? target !== null
        : typeof target === 'function';

    return isObject ? this.reflector.get(key, target) : undefined;
  }
}
