import { AccessService } from '@backend/access/access.service';
import { ActivityService } from '@backend/activity/activity.service';
import {
  ICustomerUserSnapshot,
  ISessionUserSnapshot,
} from '@backend/auth/session_user';
import { DeactivationService } from '@backend/deactivation/deactivation.service';
import { OneOnOnesService } from '@backend/one-on-one/one-on-ones.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  CreateGoalListRequest,
  CreateGoalRequest,
  GoalListToken,
  GoalState,
  GoalToken,
  IGoal,
  UpdateGoalListRequest,
  UpdateGoalRequest,
} from '@shared/goals';
import { ImpactToken } from '@shared/impacts';
import { OrganizationToken, UserRole, UserToken } from '@shared/types';
import { isManagerOf } from '@shared/users';
import {
  Equal,
  FindManyOptions,
  FindOneOptions,
  FindOptionsWhere,
  In,
  IsNull,
  Repository,
} from 'typeorm';

import { GoalActivityEventType } from '../activity/activity_event.entity';
import { GoalList } from './goal-list.entity';
import { Goal } from './goal.entity';

@Injectable()
export class GoalsService {
  private readonly logger = new Logger(GoalsService.name);

  constructor(
    @InjectRepository(Goal) private readonly goals: Repository<Goal>,
    @InjectRepository(GoalList)
    private readonly goalLists: Repository<GoalList>,
    private readonly activityService: ActivityService,
    private readonly usersService: UsersService,
    private readonly accessService: AccessService,
    private readonly oneOnOnesService: OneOnOnesService,
    private readonly deactivationService: DeactivationService,
  ) {}

  onModuleInit() {
    this.deactivationService.addDeactivator(
      async (userToken, organizationToken, entityManager) => {
        this.logger.log(
          `Removing user ${userToken} from goal and goal list followers / assigned users`,
        );
        const goalsRepository = entityManager.getRepository(Goal);
        const assignedGoals = await goalsRepository.find({
          where: {
            assignedUsers: {
              token: Equal(userToken),
            },
            organizationToken: Equal(organizationToken),
            isPublic: true,
          },
          relations: {
            assignedUsers: true,
          },
        });
        for (const assignedGoal of assignedGoals) {
          assignedGoal.assignedUsers = assignedGoal.assignedUsers.filter(
            (user) => user.token !== userToken,
          );
        }

        const followingGoals = await goalsRepository.find({
          where: {
            followers: {
              token: Equal(userToken),
            },
            organizationToken: Equal(organizationToken),
            isPublic: true,
          },
          relations: {
            followers: true,
          },
        });
        for (const followingGoal of followingGoals) {
          followingGoal.followers = followingGoal.followers.filter(
            (user) => user.token !== userToken,
          );
        }

        const goalListsRepository = entityManager.getRepository(GoalList);
        const followingLists = await goalListsRepository.find({
          where: {
            followers: {
              token: Equal(userToken),
            },
            organizationToken: Equal(organizationToken),
          },
          relations: {
            followers: true,
          },
        });
        for (const followingList of followingLists) {
          followingList.followers = followingList.followers.filter(
            (user) => user.token !== userToken,
          );
        }

        await entityManager.save([
          ...assignedGoals,
          ...followingGoals,
          ...followingLists,
        ]);
      },
    );
  }

  async goalsForEntry(
    currentUser: ICustomerUserSnapshot,
    impactToken: ImpactToken,
  ): Promise<IGoal[]> {
    const goals = await this.find({
      where: {
        organizationToken: currentUser.organizationToken,
        relatedEntries: {
          token: impactToken,
          organizationToken: currentUser.organizationToken,
        },
      },
      relations: {
        relatedEntries: true,
      },
    });
    const visibleGoals: IGoal[] = [];

    const hasUserAccessCache = new Map<UserToken, boolean>();
    for (const goal of goals) {
      if (!goal.isPublic && !hasUserAccessCache.has(goal.userToken)) {
        const hasUserAccess = await this.accessService.hasUserReadAccess(
          goal.userToken,
          currentUser.token,
        );
        hasUserAccessCache.set(goal.userToken, hasUserAccess);
      }
      const hasAccess = goal.isPublic || hasUserAccessCache.get(goal.userToken);
      if (hasAccess) {
        visibleGoals.push(goal);
      }
    }

    return visibleGoals;
  }

  async createGoal(
    currentUser: ISessionUserSnapshot,
    createGoalRequest: CreateGoalRequest,
  ) {
    const authorToken = currentUser.token;
    const {
      userToken,
      title,
      content,
      dueDate,
      isPublic,
      assignedUsers,
      followers,
      parent,
      lists,
      state,
    } = createGoalRequest;
    const token = Goal.generateToken();
    const user = await this.usersService.getByToken(userToken ?? authorToken);
    if (
      user.token !== authorToken &&
      !isManagerOf(user, authorToken) &&
      currentUser.role !== UserRole.HR_ADMIN
    ) {
      throw new BadRequestException();
    }

    await this.goals.insert({
      token,
      title,
      content,
      userToken: user.token,
      authorToken,
      organizationToken: user.organizationToken,
      dueDate: dueDate ? new Date(dueDate) : null,
      state,
      isPublic,
    });
    const goal = await this.goals.findOne({
      where: {
        token,
      },
      relations: {
        user: true,
        author: true,
      },
    });
    if (lists) {
      for (const list of lists) {
        const goalList = await this.findOneList({
          where: { token: list },
          relations: { goals: true },
        });
        if (goalList) {
          goalList.goals.push(goal);
          goalList.sortedGoals.push(goal.token);
          await this.goalLists.save(goalList);
        }
      }
    }
    if (parent) {
      const parentGoal = await this.findOne({ where: { token: parent } });
      if (parentGoal) {
        goal.parents = [parentGoal];
      }
    }
    if (assignedUsers) {
      goal.assignedUsers = await this.usersService.findAllByTokens(
        assignedUsers,
      );
    }
    if (isPublic && followers) {
      goal.followers = await this.usersService.findAllByTokens(followers);
    }
    await this.goals.save(goal);

    await this.recordActivityEvent(
      goal,
      GoalActivityEventType.GOAL_CREATED,
      authorToken,
    );
    await this.oneOnOnesService.createGoalAgendaItem(goal);
    return goal;
  }

  async createGoalList(
    userToken: UserToken,
    createGoalListRequest: CreateGoalListRequest,
  ) {
    const { followers, title, goals } = createGoalListRequest;
    const token = GoalList.generateToken();
    const user = await this.usersService.getByToken(userToken ?? userToken);
    if (user.token !== userToken && !isManagerOf(user, userToken)) {
      throw new BadRequestException();
    }

    await this.goalLists.insert({
      token,
      title,
      userToken: user.token,
      organizationToken: user.organizationToken,
    });
    const list = await this.goalLists.findOne({
      where: {
        token,
      },
      relations: {
        user: true,
      },
    });
    if (goals) {
      list.goals = await this.goals.find({
        where: {
          token: In(goals),
          organizationToken: user.organizationToken,
          isPublic: true,
        },
      });
    }
    if (followers) {
      list.followers = await this.usersService.findAllByTokens(followers);
    }
    if (goals || followers) {
      await this.goalLists.save(list);
    }

    return list;
  }

  async recordGoalCommentActivity(
    goalToken: GoalToken,
    commentUserToken: UserToken,
  ) {
    const goal = await this.goals.findOne({
      where: { token: Equal(goalToken) },
    });
    if (!goal) {
      return;
    }

    await this.recordActivityEvent(
      goal,
      GoalActivityEventType.GOAL_COMMENT,
      commentUserToken,
    );
  }

  private recordActivityEvent(
    goal: IGoal,
    eventType: GoalActivityEventType,
    userToken: UserToken,
  ) {
    return this.activityService.recordActivity({
      type: eventType,
      goalToken: goal.token,
      userToken,
      organizationToken: goal.organizationToken,
    });
  }

  async updateGoal(
    updateUserToken: UserToken,
    token: GoalToken,
    request: UpdateGoalRequest,
  ) {
    const { state, title, content, dueDate, assignedUsers, followers, parent } =
      request;
    const goal = await this.authorizeForUpdate(token, updateUserToken);
    const isAgendaRelevant =
      (state === GoalState.AT_RISK ||
        state == GoalState.OFF_TRACK ||
        state === GoalState.COMPLETED) &&
      goal.state !== state;
    if (
      (title && title != goal.title) ||
      (content && content != goal.content)
    ) {
      await this.recordActivityEvent(
        goal,
        GoalActivityEventType.GOAL_CONTENT_UPDATED,
        updateUserToken,
      );
    }
    if (title !== undefined) {
      goal.title = title;
    }
    if (content !== undefined) {
      goal.content = content;
    }
    if (state !== undefined && state !== goal.state) {
      goal.state = state;
      await this.recordActivityEvent(
        goal,
        GoalActivityEventType.GOAL_STATUS_UPDATED,
        updateUserToken,
      );
    }
    if (dueDate !== undefined && dueDate !== (goal.dueDate as any)) {
      goal.dueDate = dueDate ? new Date(dueDate) : null;
      await this.recordActivityEvent(
        goal,
        GoalActivityEventType.GOAL_DUE_DATE_UPDATED,
        updateUserToken,
      );
    }
    if (assignedUsers) {
      goal.assignedUsers = await this.usersService.findAllByTokens(
        assignedUsers,
      );
    }
    if (followers) {
      goal.followers = await this.usersService.findAllByTokens(followers);
    }
    if (parent) {
      const parentGoal = await this.findOne({ where: { token: parent } });
      if (parentGoal) {
        goal.parents = [parentGoal];
      }
    } else if (parent === null) {
      goal.parents = [];
    }
    await this.goals.save(goal);
    if (isAgendaRelevant) {
      await this.oneOnOnesService.createGoalAgendaItem(goal);
    }
    return await this.goals.findOne({
      where: {
        token,
      },
    });
  }

  async updateGoalList(
    updateUserToken: UserToken,
    token: GoalListToken,
    request: UpdateGoalListRequest,
  ) {
    const user = await this.usersService.getByToken(updateUserToken);
    const goalList = await this.goalLists.findOne({
      where: { token, organizationToken: user.organizationToken },
    });
    const { title, goals, followers } = request;
    if (title !== undefined) {
      goalList.title = title;
    }
    if (followers) {
      goalList.followers = await this.usersService.findAllByTokens(followers);
    }
    if (goals) {
      goalList.goals = await this.find({ where: { token: In(goals) } });
      goalList.sortedGoals = goals;
    }
    await this.goalLists.save(goalList);
    return goalList;
  }

  async addListGoal(
    organizationToken: OrganizationToken,
    token: GoalListToken,
    goalToken: GoalToken,
  ) {
    const goalList = await this.goalLists.findOne({
      where: { token, organizationToken },
      relations: {
        goals: true,
      },
    });
    const goal = await this.goals.findOne({
      where: {
        token: goalToken,
        organizationToken,
        isPublic: true,
      },
    });
    if (!goalList || !goal) {
      throw new BadRequestException();
    }

    goalList.goals.push(goal);
    goalList.sortedGoals.push(goal.token);
    await this.goalLists.save(goalList);
    return goalList;
  }

  async addSupportingGoal(
    organizationToken: OrganizationToken,
    parentGoalToken: GoalToken,
    supportingGoalToken: GoalToken,
  ) {
    const parentGoal = await this.goals.findOne({
      where: {
        token: parentGoalToken,
        organizationToken,
      },
    });
    const supportingGoal = await this.goals.findOne({
      where: {
        token: supportingGoalToken,
        organizationToken,
      },
      relations: {
        parents: true,
      },
    });
    if (!parentGoal || !supportingGoal) {
      throw new BadRequestException();
    }

    supportingGoal.parents = [parentGoal];
    await this.goals.save(supportingGoal);
  }

  async removeListGoal(
    organizationToken: OrganizationToken,
    token: GoalListToken,
    goalToken: GoalToken,
  ) {
    const goalList = await this.goalLists.findOne({
      where: { token, organizationToken },
      relations: {
        goals: true,
      },
    });
    const goalToRemove = await this.goals.findOne({
      where: {
        token: goalToken,
        organizationToken,
        isPublic: true,
      },
    });
    if (!goalList || !goalToRemove) {
      throw new BadRequestException();
    }

    goalList.goals = goalList.goals.filter(
      (g) => g.token !== goalToRemove.token,
    );
    goalList.sortedGoals = goalList.sortedGoals.filter(
      (token) => token !== goalToRemove.token,
    );
    await this.goalLists.save(goalList);
    return goalList;
  }

  async archiveGoal(token: GoalToken, updateUserToken: UserToken) {
    const goal = await this.authorizeForUpdate(token, updateUserToken);
    goal.archivedDate = new Date();
    await this.goals.save(goal);
    return await this.goals.findOne({
      where: {
        token,
      },
    });
  }

  async unarchiveGoal(token: GoalToken, updateUserToken: UserToken) {
    const goal = await this.authorizeForUpdate(token, updateUserToken);
    goal.archivedDate = null;
    await this.goals.save(goal);
    return await this.goals.findOne({
      where: {
        token,
      },
    });
  }

  async sortList(
    token: GoalListToken,
    organizationToken: OrganizationToken,
    sortedGoals: GoalToken[],
  ) {
    const goalList = await this.goalLists.findOne({
      where: { token, organizationToken },
    });
    if (!goalList) {
      throw new NotFoundException();
    }

    goalList.sortedGoals = sortedGoals;
    await this.goalLists.save(goalList);
    return await this.goalLists.findOne({
      where: {
        token,
      },
    });
  }

  async archiveGoalList(
    token: GoalListToken,
    organizationToken: OrganizationToken,
  ) {
    const goalList = await this.goalLists.findOne({
      where: { token, organizationToken },
    });
    if (!goalList) {
      throw new NotFoundException();
    }

    goalList.archivedDate = new Date();
    await this.goalLists.save(goalList);
    return await this.goalLists.findOne({
      where: {
        token,
      },
    });
  }

  async unarchiveGoalList(
    token: GoalListToken,
    organizationToken: OrganizationToken,
  ) {
    const goalList = await this.goalLists.findOne({
      where: {
        token: Equal(token),
        organizationToken: Equal(organizationToken),
      },
    });
    if (!goalList) {
      throw new NotFoundException();
    }

    goalList.archivedDate = null;
    await this.goalLists.save(goalList);
    return await this.goalLists.findOne({
      where: {
        token,
      },
    });
  }

  find(options: FindManyOptions<Goal>) {
    return this.goals.find(options);
  }

  findLists(options: FindManyOptions<GoalList>) {
    return this.goalLists.find(options);
  }

  findOne(options: FindOneOptions<Goal>) {
    return this.goals.findOne(options);
  }

  findOneList(options: FindOneOptions<GoalList>) {
    return this.goalLists.findOne(options);
  }

  async authorizeForRead(
    goalToken: GoalToken,
    accessUser: ISessionUserSnapshot,
  ) {
    const goal = await this.findOne({
      where: {
        token: Equal(goalToken),
        organizationToken: accessUser.organizationToken,
      },
      relations: {
        user: true,
        author: true,
        assignedUsers: true,
        followers: true,
        parents: true,
        supporting: true,
        goalLists: true,
      },
    });
    if (!goal) {
      throw new NotFoundException();
    } else if (goal.isPublic) {
      return goal;
    }

    await this.accessService.assertUserReadAccess(
      goal.userToken,
      accessUser.token,
    );
    return goal;
  }

  async authorizeForUpdate(goalToken: GoalToken, accessUserToken: UserToken) {
    const accessUser = await this.usersService.getByToken(accessUserToken);
    const goal = await this.goals.findOne({
      where: {
        token: Equal(goalToken),
        organizationToken: Equal(accessUser.organizationToken),
      },
      relations: {
        user: true,
        author: true,
        assignedUsers: true,
      },
    });
    if (!goal) {
      throw new NotFoundException();
    }
    if (!goal.isPublic) {
      if (
        goal.userToken !== accessUserToken &&
        !isManagerOf(goal.user, accessUserToken) &&
        accessUser.role !== UserRole.HR_ADMIN
      )
        throw new NotFoundException();
    }

    return goal;
  }

  async getRelevantGoals(
    userToken: UserToken,
    organizationToken: OrganizationToken,
    includePersonal = false,
  ) {
    const commonWhere: FindOptionsWhere<Goal> = {
      organizationToken,
      archivedDate: IsNull(),
    };
    const isPersonalGoal: FindOptionsWhere<Goal> = {
      ...commonWhere,
      userToken,
      isPublic: false,
    };
    const isCreatedBy: FindOptionsWhere<Goal> = {
      ...commonWhere,
      authorToken: userToken,
    };
    const isAssignedGoal: FindOptionsWhere<Goal> = {
      ...commonWhere,
      isPublic: true,
      assignedUsers: {
        token: userToken,
      },
    };
    const isFollowingGoal: FindOptionsWhere<Goal> = {
      ...commonWhere,
      isPublic: true,
      followers: {
        token: userToken,
      },
    };
    const isFollowingListContainingGoal: FindOptionsWhere<Goal> = {
      ...commonWhere,
      isPublic: true,
      goalLists: {
        followers: {
          token: userToken,
        },
      },
    };

    const goals = await this.find({
      where: includePersonal
        ? [
            isPersonalGoal,
            isCreatedBy,
            isAssignedGoal,
            isFollowingGoal,
            isFollowingListContainingGoal,
          ]
        : [
            isCreatedBy,
            isAssignedGoal,
            isFollowingGoal,
            isFollowingListContainingGoal,
          ],
    });
    return goals;
  }
}
