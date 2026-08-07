import { SetMetadata, applyDecorators } from '@nestjs/common';
import Bull from 'bull';

export const SCHEDULED_JOB_REPEAT_JOB_OPTIONS =
  'SCHEDULED_JOB_REPEAT_JOB_OPTIONS';

export function ScheduledJob(repeat: Bull.CronRepeatOptions): MethodDecorator {
  return applyDecorators(SetMetadata(SCHEDULED_JOB_REPEAT_JOB_OPTIONS, repeat));
}
