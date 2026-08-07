import { AbstractScheduler } from '@backend/job_queues/AbstractScheduler';
import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { IImpact } from '@shared/impacts';
import { UserToken } from '@shared/types';
import { Queue } from 'bull';

export interface CreateJournalEntryJobData {
  userToken: UserToken;
  impact: Partial<IImpact>;
  silent?: boolean;
}
export const CreateJournalEntryQueueName = 'CreateJournalEntry';

@Injectable()
export class CreateJournalEntryScheduler extends AbstractScheduler<CreateJournalEntryJobData> {
  constructor(
    @InjectQueue(CreateJournalEntryQueueName)
    queue: Queue<CreateJournalEntryJobData>,
  ) {
    super(queue);
  }
}
