import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { SurveyCycleToken } from '@shared/surveys';
import { Queue } from 'bull';

import { AbstractScheduler } from './AbstractScheduler';

export enum SurveyEventType {
  START = 'START',
  REMINDER = 'REMINDER',
  END = 'END',
}
export interface SurveyEventJobData {
  eventType: SurveyEventType;
  surveyCycleToken: SurveyCycleToken;
}
export const SurveyEventQueueName = 'SurveyEvent';

@Injectable()
export class SurveyEventScheduler extends AbstractScheduler<SurveyEventJobData> {
  constructor(
    @InjectQueue(SurveyEventQueueName)
    queue: Queue<SurveyEventJobData>,
  ) {
    super(queue);
  }
}
