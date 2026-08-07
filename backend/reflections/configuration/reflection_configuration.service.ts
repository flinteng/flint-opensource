import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { TransactionalEntityManager } from '@backend/common/typeorm';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AddEnrolledManagerRequest,
  AddEnrolledManagerResponse,
  CreateNextReflectionEventResponse,
  GetReflectionConfigurationResponse,
  ReflectionScheduleEventToken,
  RemoveEnrolledManagerResponse,
  SetReflectionsEnabledRequest,
  SetReflectionsEnabledResponse,
  UpdateScheduledEventRequest,
  UpdateScheduledEventResponse,
} from '@shared/reflections';
import { OrganizationToken, UserToken, isUserToken } from '@shared/types';
import {
  addDays,
  addHours,
  addWeeks,
  endOfMonth,
  format,
  isBefore,
  startOfMonth,
} from 'date-fns';
import { maxBy } from 'lodash';
import { DataSource, IsNull, Repository } from 'typeorm';

import { ReflectionsService } from '../reflections.service';
import { ReflectionConfiguration } from './reflection_configuration.entity';
import { ReflectionEnrollment } from './reflection_enrollment.entity';
import { ReflectionScheduleEvent } from './reflection_schedule_event.entity';
import { ReflectionScheduler } from './reflection_scheduler';

const EVENTS_TO_DISPLAY = 3;

// We operate on UTC, but when the frontend presents the data it's the date formatted in
// their local time - both on the admin page's schedule, and individuals viewing reflections.
// By adding 4 hours and lining up schedule to 8 PM PST, most users
// will see most of their work in the day they expect, because our period ends
// at 8 PM PST / 11 PM EST which is the 'end of day' for most of our customers.
// 12:00 AM UTC = 4 PM PST (day prior)
// 4:00 AM UTC = 8 PM PST (day prior).
// We also have to use this same adjustment when presenting the dates when sending reminders.
export const REFLECTION_TIME_OFFSET = 4;

@Injectable()
export class ReflectionConfigurationService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(ReflectionConfiguration)
    private readonly repository: Repository<ReflectionConfiguration>,
    @InjectRepository(ReflectionScheduleEvent)
    private readonly eventRepository: Repository<ReflectionScheduleEvent>,
    private readonly usersService: UsersService,
    private readonly reflectionScheduler: ReflectionScheduler,
    private readonly reflectionsService: ReflectionsService,
  ) {}

  async get(
    currentUser: ISessionUserSnapshot,
  ): Promise<GetReflectionConfigurationResponse> {
    const { enabled, enrollments, events } = await this.getConfiguration(
      currentUser.organizationToken,
    );
    const enrolled = await this.usersService.findOrganizationUsers(
      enrollments.map((e) => e.userToken),
      currentUser.organizationToken,
    );

    return {
      enabled,
      enrolled,
      schedule: events,
    };
  }

  async setReflectionsEnabled(
    currentUser: ISessionUserSnapshot,
    request: SetReflectionsEnabledRequest,
  ): Promise<SetReflectionsEnabledResponse> {
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const repository = transactionalEntityManager.getRepository(
        ReflectionConfiguration,
      );
      const configuration = await this.getConfiguration(
        currentUser.organizationToken,
        transactionalEntityManager,
      );
      configuration.enabled = request.enabled;
      await repository.save(configuration);
    });
    return {};
  }

  async addEnrolledManager(
    currentUser: ISessionUserSnapshot,
    request: AddEnrolledManagerRequest,
  ): Promise<AddEnrolledManagerResponse> {
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const enrollmentRepository =
        transactionalEntityManager.getRepository(ReflectionEnrollment);
      const config = await this.getConfiguration(
        currentUser.organizationToken,
        transactionalEntityManager,
      );
      const alreadyEnrolled = config.enrollments.some(
        (e) => e.userToken === request.userToken,
      );
      if (alreadyEnrolled) {
        return;
      }
      await enrollmentRepository.save({
        token: ReflectionEnrollment.generateToken(),
        organizationToken: config.organizationToken,
        configuration: config,
        userToken: request.userToken,
      });
    });

    return {};
  }

  async removeEnrolledManager(
    currentUser: ISessionUserSnapshot,
    userToken: UserToken,
  ): Promise<RemoveEnrolledManagerResponse> {
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const enrollmentRepository =
        transactionalEntityManager.getRepository(ReflectionEnrollment);
      const config = await this.getConfiguration(
        currentUser.organizationToken,
        transactionalEntityManager,
      );
      const enrollment = config.enrollments.find(
        (e) => e.userToken === userToken,
      );
      if (!enrollment) {
        return;
      }
      await enrollmentRepository.remove(enrollment);
    });
    return {};
  }

  async createNextEvent(
    currentUser: ISessionUserSnapshot,
  ): Promise<CreateNextReflectionEventResponse> {
    const now = new Date();
    const config = await this.getConfiguration(currentUser.organizationToken);
    const lastEvent = maxBy(config.events, 'endDate');
    const lastEndDate = lastEvent?.endDate;
    const nextMonthBase = new Date(
      lastEndDate?.getFullYear() ?? now.getFullYear(),
      (lastEndDate?.getMonth() ?? now.getMonth()) + 1,
      1,
    );

    const startDate =
      lastEvent?.endDate ??
      addHours(startOfMonth(nextMonthBase), REFLECTION_TIME_OFFSET);
    const lastDayOfMonth = endOfMonth(nextMonthBase);
    const endDateUtc =
      lastDayOfMonth.getDay() >= 5
        ? addDays(lastDayOfMonth, 5 - lastDayOfMonth.getDay())
        : addDays(lastDayOfMonth, -lastDayOfMonth.getDay() - 2);
    const endDate = addHours(endDateUtc, REFLECTION_TIME_OFFSET);
    const dueDate = addDays(endDate, 7);

    await this.createEvent(config, [
      {
        startDate,
        endDate,
        dueDate,
      },
    ]);
    return {};
  }

  async deleteEvent(
    currentUser: ISessionUserSnapshot,
    token: ReflectionScheduleEventToken,
  ): Promise<true | null> {
    if (!ReflectionScheduleEvent.isToken(token)) {
      return null;
    }

    await this.eventRepository.softDelete({
      organizationToken: currentUser.organizationToken,
      token,
      taskCreatedDate: IsNull(),
      draftCreatedDate: IsNull(),
    });
    return true;
  }

  async updateScheduledEvent(
    currentUser: ISessionUserSnapshot,
    token: ReflectionScheduleEventToken,
    request: UpdateScheduledEventRequest,
  ): Promise<UpdateScheduledEventResponse> {
    if (!token) {
      return null;
    }
    const event = await this.eventRepository.findOneBy({
      token,
      organizationToken: currentUser.organizationToken,
    });
    const startDate = new Date(request.startDate);
    const endDate = new Date(request.endDate);
    const dueDate = new Date(request.dueDate);
    const draftDate = new Date(request.draftDate);
    const taskDate = new Date(request.taskDate);

    if (!event) {
      return null;
    }
    if (startDate > endDate || startDate > dueDate) {
      return null;
    }
    if (endDate > dueDate) {
      return null;
    }
    if (draftDate > dueDate || draftDate > taskDate) {
      return null;
    }
    if (taskDate > dueDate) {
      return null;
    }

    const updateReflections =
      event.draftCreatedDate &&
      (event.startDate.getTime() !== startDate.getTime() ||
        event.endDate.getTime() !== endDate.getTime() ||
        event.title != request.title);
    const updateDueDate =
      event.taskCreatedDate && event.dueDate.getTime() !== dueDate.getTime();

    event.title = request.title;
    event.startDate = new Date(request.startDate);
    event.endDate = new Date(request.endDate);
    event.dueDate = new Date(request.dueDate);
    event.draftDate = new Date(request.draftDate);
    event.taskDate = new Date(request.taskDate);

    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const repository = transactionalEntityManager.getRepository(
        ReflectionScheduleEvent,
      );

      if (updateReflections || updateDueDate) {
        await this.reflectionsService.updateEventReflection(
          {
            organizationToken: event.organizationToken,
            reflectionScheduleEventToken: event.token,
            reflection: updateReflections
              ? {
                  title: request.title,
                  startDate,
                  endDate,
                }
              : null,
            dueDate: updateDueDate ? dueDate : null,
          },
          transactionalEntityManager,
        );
      }
      await repository.save(event);
    });

    return {};
  }

  async sendReflectionNow(
    managerToken: UserToken,
    startDate: Date,
    endDate: Date,
  ): Promise<true | null> {
    if (!isUserToken(managerToken)) {
      return null;
    }
    const manager = await this.usersService.getByToken(managerToken);
    if (!manager) {
      return null;
    }

    if (isBefore(endDate, startDate)) {
      return null;
    }
    const reportTokens = await this.usersService.getReportTokens(
      manager.token,
      manager.organizationToken,
    );
    await this.reflectionScheduler.sendNow(
      manager,
      startDate,
      endDate,
      reportTokens,
    );
    return true;
  }

  async reconcileReflectionSchedule(organizationToken: OrganizationToken) {
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const config = await this.getConfiguration(
        organizationToken,
        transactionalEntityManager,
      );
      if (config.events.length < EVENTS_TO_DISPLAY) {
        const now = new Date();
        const ranges = [];
        for (let i = 0; i < EVENTS_TO_DISPLAY - config.events.length; i++) {
          const startDate = new Date(
            now.getFullYear(),
            now.getMonth() + 1 + i,
            1,
          );
          const endDate = new Date(
            startDate.getFullYear(),
            startDate.getMonth() + 1,
            0,
          );
          const dueDate = addWeeks(endDate, 1);
          ranges.push({ startDate, endDate, dueDate });
        }
        await this.createEvent(config, ranges, transactionalEntityManager);
      }
    });
  }

  private async createEvent(
    config: ReflectionConfiguration,
    partials: Array<
      Pick<ReflectionScheduleEvent, 'startDate' | 'endDate' | 'dueDate'>
    >,
    transactionalEntityManager?: TransactionalEntityManager,
  ): Promise<ReflectionScheduleEvent[]> {
    const repository =
      transactionalEntityManager?.getRepository(ReflectionScheduleEvent) ??
      this.eventRepository;
    const events = [];
    for (const { startDate, endDate, dueDate } of partials) {
      const event = this.eventRepository.create({
        token: ReflectionScheduleEvent.generateToken(),
        organizationToken: config.organizationToken,
        configuration: config,
        title: `${format(endDate, 'MMMM yyyy')} Reflection`,
        startDate,
        endDate,
        dueDate,
        draftDate: endDate,
        taskDate: endDate,
      });
      events.push(event);
    }
    return await repository.save(events);
  }

  private async getConfiguration(
    organizationToken: OrganizationToken,
    transactionalEntityManager?: TransactionalEntityManager,
  ): Promise<ReflectionConfiguration> {
    const repository =
      transactionalEntityManager?.getRepository(ReflectionConfiguration) ??
      this.repository;
    const existingConfiguration = await repository.findOne({
      where: {
        organizationToken,
      },
      order: { events: { startDate: 'ASC' } },
      relations: ['enrollments', 'events'],
    });
    if (!existingConfiguration) {
      return await repository.save({
        token: ReflectionConfiguration.generateToken(),
        organizationToken,
        enabled: false,
        enrollments: [],
      });
    }
    return existingConfiguration;
  }
}
