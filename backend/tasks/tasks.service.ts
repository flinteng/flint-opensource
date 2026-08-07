import { TransactionalEntityManager } from '@backend/common/typeorm';
import { FeaturesService } from '@backend/features/features.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { Feature } from '@shared/features';
import { IImpact, ISuggestedEntry, ImpactToken } from '@shared/impacts';
import { IReflection, ReflectionToken } from '@shared/reflections';
import {
  ITask,
  OrganizationToken,
  TaskFilter,
  TaskToken,
  TaskType,
  UserToken,
} from '@shared/types';
import {
  DataSource,
  FindManyOptions,
  FindOneOptions,
  FindOptionsWhere,
  In,
  IsNull,
  Not,
} from 'typeorm';

import { Task } from './task.entity';

@Injectable()
export class TasksService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly featuresService: FeaturesService,
  ) {}

  get repository() {
    return this.dataSource.getRepository(Task);
  }

  async get(
    token: TaskToken,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(Task) ?? this.repository;

    return await repository.findOne({
      where: { token },
      relations: [
        'feedbackRequests',
        'feedbackRequests.feedback',
        'feedbackRequests.feedback.responses',
        'reviewCycle',
      ],
    });
  }

  async findOne(
    options: FindOneOptions<Task>,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(Task) ?? this.repository;

    return await repository.findOne(options);
  }

  async deleteAll(taskTokens: TaskToken[]) {
    await this.repository.softDelete({
      token: In(taskTokens),
    });
  }

  async softDelete(options: FindOptionsWhere<Task>) {
    return await this.repository.softDelete(options);
  }

  async removeRecindedImpactEntryTasks(
    impactToken: string,
    newCollaboratorTokens: UserToken[],
  ) {
    await this.repository.softDelete({
      impactToken,
      assignedToken: Not(In(newCollaboratorTokens)),
    });
  }

  /**
   * @returns The task if one was created or null otherwise
   */
  async createImpactEntryTaskIfNeeded(
    attributes: Partial<Task>,
    impact: IImpact,
  ) {
    const existingTask = await this.repository.findOneBy({
      assignedToken: attributes.assignedToken,
      type: TaskType.IMPACT_ENTRY_FEEDBACK,
      impact: { token: impact.token },
    });
    // do not create duplicate tasks for the same entry
    if (existingTask) {
      return null;
    }

    const token = Task.generateToken();
    const task = await this.repository.create({
      organizationToken: impact.organizationToken,
      ...attributes,
      type: TaskType.IMPACT_ENTRY_FEEDBACK,
      token,
    });
    task.impact = impact;
    await this.repository.save(task);
    return await this.get(token);
  }

  async createSuggestedEntryTask(suggestion: ISuggestedEntry) {
    const token = Task.generateToken();
    await this.repository.insert({
      token,
      title: `You received a suggestion to log an accomplishment`,
      assignedToken: suggestion.user.token,
      suggestedEntry: suggestion,
      type: TaskType.SUGGESTED_ENTRY,
      organizationToken: suggestion.user.organizationToken,
    });
  }

  async complete(
    token: TaskToken,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const task = await this.get(token, transactionalEntityManager);
    if (!task) {
      throw new NotFoundException();
    }

    return await this.completeTask(task, transactionalEntityManager);
  }

  async decline(token: TaskToken) {
    const task = await this.get(token);
    if (!task) {
      throw new NotFoundException();
    }

    task.declinedDate = new Date(Date.now());
    await this.repository.save(task);

    return task;
  }

  async delete(token: TaskToken) {
    await this.repository.softDelete({ token });
  }

  findImpactTask(
    impactToken: ImpactToken,
    assignedToken: UserToken,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(Task) ?? this.repository;
    return repository.findOneBy({
      impact: { token: impactToken },
      assignedToken,
    });
  }

  findAndCount(options: FindManyOptions<Task>) {
    return this.repository.findAndCount(options);
  }

  async findAssigned(
    assignedToken: UserToken,
    organizationToken: OrganizationToken,
    filter = TaskFilter.ALL,
    limit?: number,
  ) {
    const whereClause: FindOptionsWhere<Task> = {
      assignedToken,
      type: In([
        TaskType.FEEDBACK_REQUEST,
        TaskType.IMPACT_ENTRY_FEEDBACK,
        TaskType.SUGGESTED_ENTRY,
        TaskType.REFLECTION,
        TaskType.SURVEY,
      ]),
      organizationToken,
    };
    if (filter === TaskFilter.OPEN) {
      whereClause.completedDate = IsNull();
      whereClause.declinedDate = IsNull();
    } else if (filter === TaskFilter.COMPLETED) {
      whereClause.completedDate = Not(IsNull());
    } else if (filter === TaskFilter.DECLINED) {
      whereClause.declinedDate = Not(IsNull());
    }

    const tasks = await this.repository.find({
      where: whereClause,
      order: {
        createdDate: 'DESC',
      },
      take: limit,
      relations: [
        'feedbackRequests',
        'feedbackRequests.feedback',
        'impact',
        'impact.user',
        'suggestedEntry',
        'suggestedEntry.suggestor',
        'reflection',
        'reviewCycle',
        'surveyCycle',
      ],
    });

    return tasks;
  }

  async findImpactFeedbackTasks(assignedToken: UserToken) {
    const where: FindOptionsWhere<Task> = {
      type: TaskType.IMPACT_ENTRY_FEEDBACK,
      assignedToken,
    };

    const tasks = await this.repository.find({
      where,
      order: {
        impact: {
          date: 'DESC',
        },
      },
      relations: ['impact', 'impact.user'],
    });

    // TODO(james) Is this useful?
    const validTasks = tasks.filter((task) => {
      if (task.type === TaskType.IMPACT_ENTRY_FEEDBACK && !task.impact) {
        return false;
      }

      return true;
    });

    return validTasks;
  }

  async getUserTasks(userTokens: UserToken[]) {
    return await this.repository.find({
      where: {
        assignedToken: In(userTokens),
      },
    });
  }

  async countOutstanding(
    assignedToken: UserToken,
    organizationToken: OrganizationToken,
  ) {
    const reviewCyclesEnabled = await this.featuresService.booleanValue(
      Feature.REVIEW_CYCLES,
      organizationToken,
    );
    const reflectionsEnabled = await this.featuresService.booleanValue(
      Feature.REFLECTIONS,
      organizationToken,
    );
    return await this.repository.countBy({
      type: In([
        TaskType.FEEDBACK_REQUEST,
        TaskType.IMPACT_ENTRY_FEEDBACK,
        TaskType.SUGGESTED_ENTRY,
        TaskType.SURVEY,
        ...(reflectionsEnabled || reviewCyclesEnabled
          ? [TaskType.REFLECTION]
          : []),
      ]),
      organizationToken,
      assignedToken,
      completedDate: IsNull(),
      declinedDate: IsNull(),
    });
  }

  async findImpactReminderTasks() {
    return await this.repository.find({
      where: {
        type: TaskType.IMPACT_ENTRY_FEEDBACK,
        completedDate: IsNull(),
        firstReminderSentDate: IsNull(),
        declinedDate: IsNull(),
      },
      relations: ['impact', 'impact.user'],
    });
  }

  async setFirstReminderSentDate(task: ITask) {
    task.firstReminderSentDate = new Date();
    await this.repository.save(task);
  }

  async updateReflectionTasks(
    reflectionTokens: ReflectionToken[],
    update: Partial<
      Pick<
        ITask,
        'dueDate' | 'firstReminderSentDate' | 'secondReminderSentDate'
      >
    >,
    transactionalEntityManager: TransactionalEntityManager,
  ) {
    const repository = transactionalEntityManager.getRepository(Task);
    await repository.update({ reflectionToken: In(reflectionTokens) }, update);
  }

  async create(attrs: Partial<ITask>) {
    const token = Task.generateToken();
    const task = await this.repository.create({ ...attrs, token });
    await this.repository.save(task);
    return task;
  }

  async getReflectionTasks(
    reflectionTokens: ReflectionToken[],
  ): Promise<ITask[]> {
    return await this.repository.findBy({
      reflectionToken: In(reflectionTokens),
    });
  }

  async createReflectionTasks(
    reflections: IReflection[],
    dueDate?: Date,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager.getRepository(Task) ?? this.repository;
    const tasks = reflections.map((reflection) =>
      repository.create({
        token: Task.generateToken(),
        title: `Reflect on recent work`,
        assignedToken: reflection.authorToken,
        reflection,
        type: TaskType.REFLECTION,
        organizationToken: reflection.organizationToken,
        dueDate,
      }),
    );
    await repository.insert(tasks);
  }

  async completeReflectionTask(
    reflection: IReflection,
    transactionalEntityManager: TransactionalEntityManager,
  ) {
    const repository = transactionalEntityManager.getRepository(Task);
    const task = await repository.findOne({
      where: {
        assignedToken: reflection.authorToken,
        organizationToken: reflection.organizationToken,
        reflection: { token: reflection.token },
        type: TaskType.REFLECTION,
        completedDate: IsNull(),
        declinedDate: IsNull(),
      },
    });
    if (!task) {
      return;
    }
    await this.completeTask(task, transactionalEntityManager);
  }

  async deleteReflectionTasks(request: {
    reflectionTokens: ReflectionToken[];
    em?: TransactionalEntityManager;
    undo?: boolean;
  }) {
    const { reflectionTokens, em, undo } = request;
    const repository = em?.getRepository(Task) ?? this.repository;
    if (undo) {
      await repository
        .createQueryBuilder()
        .restore()
        .where({
          reflectionToken: In(reflectionTokens),
        })
        .execute();
    } else {
      await repository
        .createQueryBuilder()
        .softDelete()
        .where({
          reflectionToken: In(reflectionTokens),
        })
        .execute();
    }
  }

  async deleteReflectionTask(
    reflection: IReflection,
    transactionalEntityManager: TransactionalEntityManager,
  ) {
    const repository = transactionalEntityManager.getRepository(Task);
    const task = await repository.findOneBy({
      assignedToken: reflection.authorToken,
      organizationToken: reflection.organizationToken,
      reflection: { token: reflection.token },
      type: TaskType.REFLECTION,
    });
    if (task) {
      await repository.softRemove(task);
    }
  }

  private async completeTask(
    task: Task,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(Task) ?? this.repository;

    task.completedDate = new Date(Date.now());
    task.declinedDate = null;

    await repository.save(task);
    return task;
  }
}
