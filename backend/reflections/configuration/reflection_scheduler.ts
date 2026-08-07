import { FeaturesService } from '@backend/features/features.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { TasksService } from '@backend/tasks/tasks.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { HOUR_IN_MILLISECONDS } from '@shared/constants';
import { Feature } from '@shared/features';
import { formatDate } from '@shared/formatDate';
import { NotificationType } from '@shared/notitifications';
import {
  IReflection,
  ReflectionScheduleEventToken,
  ReflectionState,
  ReflectionToken,
  SendReflectionDraftsResponse,
  SendReflectionTasksResponse,
} from '@shared/reflections';
import { ITask, IUser, OrganizationToken, UserToken } from '@shared/types';
import { KnownBlock } from '@slack/types';
import { addHours, format } from 'date-fns';
import { groupBy } from 'lodash';
import { DataSource, IsNull, MoreThanOrEqual, Not, Repository } from 'typeorm';

import {
  ReflectionSpec,
  ReflectionsService,
  editReflectionUrl,
} from '../reflections.service';
import { ReflectionConfiguration } from './reflection_configuration.entity';
import { REFLECTION_TIME_OFFSET } from './reflection_configuration.service';
import { ReflectionScheduleEvent } from './reflection_schedule_event.entity';

@Injectable()
export class ReflectionScheduler {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(ReflectionScheduleEvent)
    private readonly eventRepository: Repository<ReflectionScheduleEvent>,
    private readonly usersService: UsersService,
    private readonly featuresService: FeaturesService,
    private readonly reflectionsService: ReflectionsService,
    private readonly tasksService: TasksService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly organizationsService: OrganizationsService,
  ) {}

  async sendDrafts(
    organizationToken: OrganizationToken,
    eventToken: ReflectionScheduleEventToken,
  ): Promise<SendReflectionDraftsResponse | null> {
    const reflectionsEnabled = await this.featuresService.booleanValue(
      Feature.REFLECTIONS,
      organizationToken,
    );
    if (!reflectionsEnabled) {
      return null;
    }

    const { event, managerTokens } = await this.dataSource.transaction(
      async (transactionalEntityManager) => {
        const configRepository = transactionalEntityManager.getRepository(
          ReflectionConfiguration,
        );
        const eventRepository = transactionalEntityManager.getRepository(
          ReflectionScheduleEvent,
        );
        const config = await configRepository.findOne({
          where: { organizationToken },
          relations: ['enrollments'],
        });

        const event = await eventRepository.findOne({
          where: {
            token: eventToken,
            organizationToken,
            draftCreatedDate: IsNull(),
            taskCreatedDate: IsNull(),
          },
        });

        return {
          event,
          managerTokens: config?.enrollments?.map((e) => e.userToken) ?? [],
        };
      },
    );
    if (!event) {
      return null;
    }

    const results = await this.createReflectionSpecFromEvent(
      organizationToken,
      event,
      managerTokens,
    );

    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const eventRepository = transactionalEntityManager.getRepository(
        ReflectionScheduleEvent,
      );
      await this.reflectionsService.createReflections(
        results,
        transactionalEntityManager,
      );
      await eventRepository.update(
        {
          token: eventToken,
          organizationToken,
        },
        {
          draftCreatedDate: () => 'NOW()',
          draftDate: () => 'NOW()',
        },
      );
    });

    return {};
  }

  async sendTasks(
    organizationToken: OrganizationToken,
    eventToken: ReflectionScheduleEventToken,
  ): Promise<SendReflectionTasksResponse | null> {
    const reflectionsEnabled = await this.featuresService.booleanValue(
      Feature.REFLECTIONS,
      organizationToken,
    );
    if (!reflectionsEnabled) {
      return null;
    }
    const event = await this.eventRepository.findOne({
      where: {
        token: eventToken,
        organizationToken,
        draftCreatedDate: Not(IsNull()),
        taskCreatedDate: IsNull(),
      },
    });

    if (!event) {
      return null;
    }

    const allReflections = await this.reflectionsService.getByEvent(
      organizationToken,
      event.token,
      [ReflectionState.SHARED, ReflectionState.DRAFT],
    );
    const allDraftReflections = allReflections.filter(
      (r) => r.state === ReflectionState.DRAFT,
    );

    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const eventRepository = transactionalEntityManager.getRepository(
        ReflectionScheduleEvent,
      );
      await this.tasksService.createReflectionTasks(
        allDraftReflections,
        event.dueDate,
        transactionalEntityManager,
      );
      await eventRepository.update(
        {
          token: eventToken,
          organizationToken,
        },
        {
          taskDate: () => 'NOW()',
          taskCreatedDate: () => 'NOW()',
        },
      );
    });

    const reflectionsByManager = groupBy(allDraftReflections, 'authorToken');
    const managerTokens = Object.keys(reflectionsByManager);
    for (const managerToken of managerTokens) {
      const managerReflections = reflectionsByManager[managerToken];
      await this.sendTaskNotification(
        event,
        managerReflections[0].author,
        managerReflections,
      );
    }

    return {};
  }

  async sendNow(
    manager: IUser,
    startDate: Date,
    endDate: Date,
    reportTokens: UserToken[],
  ) {
    const specs = [];

    for (const reportToken of reportTokens) {
      const spec = await this.reflectionsService.createReflectionSpec({
        reflectionScheduleEventToken: null,
        title: `${format(endDate, 'MMMM yyyy')} Reflection`,
        startDate,
        endDate,
        manager,
        reportToken,
      });
      specs.push(spec);
    }

    await this.dataSource.transaction(async (transactionalEntityManager) => {
      await this.reflectionsService.createReflections(
        specs,
        transactionalEntityManager,
      );
    });
  }

  async sendTaskReminders() {
    const organizations = await this.organizationsService.findWhere(0, 1000, {
      sandboxMode: false,
    });
    for (const organization of organizations.results) {
      if (!organization.activationDate) {
        continue;
      }
      const reflectionsEnabled = await this.featuresService.booleanValue(
        Feature.REFLECTIONS,
        organization.token,
      );
      if (!reflectionsEnabled) {
        continue;
      }
      await this.sendOrganizationTaskReminders(organization.token);
    }
  }

  private async sendOrganizationTaskReminders(
    organizationToken: OrganizationToken,
  ) {
    const events = await this.eventRepository.find({
      where: {
        organizationToken,
        taskCreatedDate: Not(IsNull()),
        dueDate: MoreThanOrEqual(new Date()),
      },
    });
    for (const event of events) {
      const firstReminderDue = this.isFirstReminderDue(event);
      const secondReminderDue = this.isSecondReminderDue(event);

      if (!firstReminderDue && !secondReminderDue) {
        continue;
      }

      const incompleteReflections = await this.reflectionsService.getByEvent(
        organizationToken,
        event.token,
        [ReflectionState.DRAFT],
      );
      const reflectionsByManager = groupBy(
        incompleteReflections,
        'authorToken',
      );

      for (const managerToken of Object.keys(reflectionsByManager)) {
        const reflections = reflectionsByManager[managerToken];
        // Being in this loop guarantees we have at least one reflection,
        // all the reflections will have the same author/manager, and
        // at least the second or first reminder is due.
        const manager = reflections[0].author;
        await this.sendManagerTaskReminders(
          manager,
          event,
          reflections,
          secondReminderDue ? 'second' : 'first',
        );
      }
    }
  }

  private async sendManagerTaskReminders(
    manager: IUser,
    event: ReflectionScheduleEvent,
    reflections: IReflection[],
    reminder: 'first' | 'second',
  ) {
    const reflectionTokens = reflections.map((r) => r.token);
    const incompleteTasks = await this.tasksService.getReflectionTasks(
      reflectionTokens,
    );
    const tasksByReflection = incompleteTasks.reduce((map, task) => {
      map.set(task.reflectionToken, task);
      return map;
    }, new Map<ReflectionToken, ITask>());

    const reminderSent = reflections.every((r) => {
      const task = tasksByReflection.get(r.token);
      return (
        (reminder === 'first' && task.firstReminderSentDate) ||
        (reminder === 'second' && task.secondReminderSentDate)
      );
    });

    if (reminderSent) {
      return;
    }

    const blocks = [
      ...this.reflectionReminderHeader(event),
      ...reflections.flatMap((r) => this.reflectionTaskReminderBlocks(r)),
    ];

    const managerReflectionTokens = reflections.map((r) => r.token);

    await this.slackNotificationsService.sendNotification(
      manager,
      blocks,
      NotificationType.REFLECTION_DUE_REMINDER,
    );

    await this.dataSource.transaction(async (transactionalEntityManager) => {
      await this.tasksService.updateReflectionTasks(
        managerReflectionTokens,
        reminder === 'first'
          ? { firstReminderSentDate: new Date() }
          : { secondReminderSentDate: new Date() },
        transactionalEntityManager,
      );
    });
  }

  private reflectionReminderHeader(
    event: ReflectionScheduleEvent,
  ): KnownBlock[] {
    // We have to do this same adjustment because we want to present the date
    // our users see, not the UTC time which is technically the following day
    // for UTC/PST users.
    const date = formatDate(addHours(event.dueDate, -REFLECTION_TIME_OFFSET));
    return [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `:hourglass_flowing_sand: Reminder: Reflections are due on ${date}`,
        },
      },
      {
        type: 'divider',
      },
    ];
  }

  private reflectionTaskReminderBlocks(reflection: IReflection): KnownBlock[] {
    return [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*${reflection.receiver.name}*`,
        },
        accessory: {
          type: 'button',
          text: {
            type: 'plain_text',
            emoji: true,
            text: 'Complete in Flint',
          },
          url: editReflectionUrl(reflection.token),
        },
      },
    ];
  }

  private isFirstReminderDue(event: ReflectionScheduleEvent): boolean {
    // Reflection due dates are hardcoded to 3:59 AM UTC (e.g. 7:59 PM the prior day PST / 10:59 PM EST the day prior).
    // but we want to send reminders at 1 PM EST.
    // Key dates from the EST PoV:
    // On the due date                (T2), at 1 PM the task is due in 9 hours 59 minutes 59 seconds.
    // The day prior to the due date  (T1), at 1 PM the task is due in 24 hours + 9 hours 59 minutes,
    // Two days prior to the due date (T0), at 1 PM for a task due in 48 hours + 9 hours 59 minutes,
    // ------
    // We adjust our hour comparisons since we want to send a notification at T0 and T2, plus
    // one hour buffer room since `new Date()` is not a monotonically increasing clock
    // the cron may run at the correct time, then jump 2ms backward, then `new Date()` is called
    // here and we miss the run.
    // See more: https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/High_precision_timing
    const hoursUntilDue = Math.floor(
      (event.dueDate.getTime() - new Date().getTime()) / HOUR_IN_MILLISECONDS,
    );

    return hoursUntilDue <= 48 + 10 + 1;
  }

  private isSecondReminderDue(event: ReflectionScheduleEvent): boolean {
    const hoursUntilDue = Math.floor(
      (event.dueDate.getTime() - new Date().getTime()) / HOUR_IN_MILLISECONDS,
    );
    return hoursUntilDue < 10 + 1;
  }

  private async createReflectionSpecFromEvent(
    organizationToken: OrganizationToken,
    event: ReflectionScheduleEvent,
    managerTokens: UserToken[],
  ): Promise<ReflectionSpec[]> {
    const { startDate, endDate } = event;
    const managers = await this.usersService.findOrganizationUsers(
      managerTokens,
      organizationToken,
    );

    const specs: ReflectionSpec[] = [];
    for (const manager of managers) {
      const reportTokens = await this.usersService.getReportTokens(
        manager.token,
        organizationToken,
      );
      for (const reportToken of reportTokens) {
        const spec = await this.reflectionsService.createReflectionSpec({
          reflectionScheduleEventToken: event.token,
          title: event.title,
          startDate,
          endDate,
          manager,
          reportToken,
        });
        specs.push(spec);
      }
    }

    return specs;
  }

  private async sendTaskNotification(
    event: ReflectionScheduleEvent,
    manager: IUser,
    reflections: IReflection[],
  ) {
    for (const reflection of reflections) {
      if (reflection.authorToken !== manager.token) {
        throw new Error("Can't notify manager of a reflection they don't own");
      }
    }
    const startDate = formatDate(event.startDate);
    const endDate = formatDate(event.endDate);
    const headingBlocks: KnownBlock[] = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*${event.title}*\nIt's time to reflect on your team's work from  ${startDate} - ${endDate}`,
        },
      },
      {
        type: 'divider',
      },
    ];
    const reflectionBlocks = reflections.flatMap((r) =>
      this.createReflectionBlocks(r),
    );

    await this.slackNotificationsService.sendNotification(
      manager,
      [...headingBlocks, ...reflectionBlocks],
      NotificationType.REFLECTION_TASK_RECEIVED,
    );
  }

  private createReflectionBlocks(reflection: IReflection): KnownBlock[] {
    const entryCount = reflection.accomplishments.length;
    const title = `*${reflection.receiver.name}*`;
    const message =
      entryCount > 0 ? `${title}\n${entryCount} Journal Entries` : title;
    return [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: message,
        },
        accessory: {
          type: 'button',
          text: {
            type: 'plain_text',
            emoji: true,
            text: 'Complete in Flint',
          },
          url: editReflectionUrl(reflection.token),
        },
      },
    ];
  }
}
