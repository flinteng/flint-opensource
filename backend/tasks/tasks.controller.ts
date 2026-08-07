import { AccessService } from '@backend/access/access.service';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { QuestionsService } from '@backend/questions/questions.service';
import { UsersService } from '@backend/users/users.service';
import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  CUSTOMER_USER_ROLES,
  TaskFilter,
  TaskResult,
  TaskToken,
  UserRole,
  UserToken,
  isUserToken,
} from '@shared/types';

import { TasksService } from './tasks.service';

@Controller('tasks')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER)
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly usersService: UsersService,
    private readonly accessService: AccessService,
    private readonly questionsService: QuestionsService,
  ) {}

  @Get()
  async get(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('filter')
    filter?: TaskFilter,
    @Query('limit')
    limit?: number,
    @Query('userToken')
    userToken?: UserToken,
  ) {
    if (userToken) {
      await this.accessService.assertUserReadAccess(
        userToken,
        currentUser.token,
      );
    }

    const tasks = await this.tasksService.findAssigned(
      userToken ?? currentUser.token,
      currentUser.organizationToken,
      filter,
      limit,
    );
    const userTokens = tasks.flatMap((task) =>
      [
        task.assignedToken,
        task.feedbackRequests?.[0]?.receiverToken,
        task.feedbackRequests?.[0]?.giverToken,
        task.feedbackRequests?.[0]?.requesterToken,
        task.impact?.user?.token,
        task.suggestedEntry?.suggestor?.token,
        task.reflection?.receiverToken,
      ].filter(isUserToken),
    );
    const userMap = await this.usersService.createUserMap(userTokens);
    return { tasks, userMap };
  }

  @Get('outstandingCount')
  getOutstandingTaskCount(@CurrentUser() currentUser: ISessionUserSnapshot) {
    return this.tasksService.countOutstanding(
      currentUser.token,
      currentUser.organizationToken,
    );
  }

  @Get(':taskToken')
  async getTask(
    @Param('taskToken') taskToken: TaskToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const task = await this.tasksService.get(taskToken);
    if (
      !task ||
      (task.assignedToken !== currentUser.token &&
        currentUser.role !== UserRole.SUPER)
    ) {
      throw new NotFoundException();
    }

    if (task.feedbackRequests?.length > 0) {
      await this.questionsService.injectQuestions(task.feedbackRequests);
      await this.questionsService.injectQuestions(
        task.feedbackRequests[0].feedback?.responses,
      );
    }

    const userTokens = task.feedbackRequests
      .flatMap((fr) => [fr.receiverToken, fr.giverToken, fr.requesterToken])
      .filter(isUserToken);
    const userMap = await this.usersService.createUserMap([
      task.assignedToken,
      ...userTokens,
    ]);

    return { task, userMap } as TaskResult;
  }

  @Put(':taskToken/complete')
  async completeTask(
    @Param('taskToken') taskToken: TaskToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const task = await this.tasksService.get(taskToken);
    if (!task || task.assignedToken !== currentUser.token) {
      throw new NotFoundException();
    }

    await this.tasksService.complete(taskToken);
  }

  @Put(':taskToken/decline')
  async declineTask(
    @Param('taskToken') taskToken: TaskToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const task = await this.tasksService.get(taskToken);
    if (!task || task.assignedToken !== currentUser.token) {
      throw new NotFoundException();
    }

    await this.tasksService.decline(taskToken);
  }
}
