import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { ImpactToken } from '@shared/impacts';
import { OrganizationToken } from '@shared/types';
import { Queue } from 'bull';

import { AbstractScheduler } from './AbstractScheduler';

export interface CreateJournalAgendaItemJobData {
  token: ImpactToken;
  organizationToken: OrganizationToken;
}
export const CreateJournalAgendaItemQueueName = 'CreateJournalAgendaItem';

@Injectable()
export class CreateJournalAgendaItemEventScheduler extends AbstractScheduler<CreateJournalAgendaItemJobData> {
  constructor(
    @InjectQueue(CreateJournalAgendaItemQueueName)
    queue: Queue<CreateJournalAgendaItemJobData>,
  ) {
    super(queue);
  }
}
