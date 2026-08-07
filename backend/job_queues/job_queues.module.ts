import { BullModule } from '@nestjs/bull';
import { Global, Module } from '@nestjs/common';

import {
  ActivityNotificationQueueName,
  ActivityNotificationScheduler,
} from './ActivityNotificationScheduler';
import {
  CreateJournalAgendaItemEventScheduler,
  CreateJournalAgendaItemQueueName,
} from './CreateJournalAgendaItemEventScheduler';
import {
  CreateJournalEntryQueueName,
  CreateJournalEntryScheduler,
} from './CreateJournalEntryScheduler';
import {
  DebugBedrockConfigurationQueueName,
  DebugBedrockConfigurationScheduler,
} from './DebugBedrockConfigurationScheduler';
import {
  GenerateBedrockReportQueueName,
  GenerateBedrockReportScheduler,
} from './GenerateBedrockReportScheduler';
import {
  InternalNotificationQueueName,
  InternalNotificationScheduler,
} from './InternalNotificationScheduler';
import {
  OneOnOneEventQueueName,
  OneOnOneEventScheduler,
} from './OneOnOneEventScheduler';
import {
  ReviewCycleBatchEventQueueName,
  ReviewCycleBatchEventScheduler,
} from './ReviewCycleBatchEventScheduler';
import {
  ReviewCycleEventQueueName,
  ReviewCycleEventScheduler,
} from './ReviewCycleEventScheduler';
import {
  SendBedrockReportQueueName,
  SendBedrockReportScheduler,
} from './SendBedrockReportScheduler';
import {
  SurveyEventQueueName,
  SurveyEventScheduler,
} from './SurveyEventScheduler';
import {
  SynchronizeUsersQueueName,
  SynchronizeUsersScheduler,
} from './SynchronizeUsersScheduler';
import {
  UpdateAlignmentIndicatorQueueName,
  UpdateAlignmentIndicatorScheduler,
} from './UpdateAlignmentIndicatorScheduler';

@Global()
@Module({
  imports: [
    BullModule.registerQueue(
      {
        name: SynchronizeUsersQueueName,
      },
      {
        name: SurveyEventQueueName,
      },
      {
        name: ReviewCycleEventQueueName,
      },
      {
        name: OneOnOneEventQueueName,
      },
      {
        name: ReviewCycleBatchEventQueueName,
      },
      {
        name: CreateJournalAgendaItemQueueName,
      },
      {
        name: UpdateAlignmentIndicatorQueueName,
      },
      {
        name: ActivityNotificationQueueName,
      },
      {
        name: GenerateBedrockReportQueueName,
      },
      {
        name: CreateJournalEntryQueueName,
      },
      {
        name: SendBedrockReportQueueName,
      },
      {
        name: DebugBedrockConfigurationQueueName,
      },
      {
        name: InternalNotificationQueueName,
      },
    ),
  ],
  providers: [
    SynchronizeUsersScheduler,
    SurveyEventScheduler,
    ReviewCycleEventScheduler,
    ReviewCycleBatchEventScheduler,
    OneOnOneEventScheduler,
    CreateJournalAgendaItemEventScheduler,
    UpdateAlignmentIndicatorScheduler,
    ActivityNotificationScheduler,
    GenerateBedrockReportScheduler,
    CreateJournalEntryScheduler,
    SendBedrockReportScheduler,
    DebugBedrockConfigurationScheduler,
    InternalNotificationScheduler,
  ],
  exports: [
    SynchronizeUsersScheduler,
    SurveyEventScheduler,
    ReviewCycleEventScheduler,
    ReviewCycleBatchEventScheduler,
    OneOnOneEventScheduler,
    CreateJournalAgendaItemEventScheduler,
    UpdateAlignmentIndicatorScheduler,
    ActivityNotificationScheduler,
    GenerateBedrockReportScheduler,
    CreateJournalEntryScheduler,
    SendBedrockReportScheduler,
    DebugBedrockConfigurationScheduler,
    InternalNotificationScheduler,
  ],
})
export class JobQueuesModule {}
