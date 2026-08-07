import { AccessService } from '@backend/access/access.service';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  ICustomerUserSnapshot,
  ISessionUserSnapshot,
} from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import { Impact } from '@backend/impacts/impact.entity';
import { UsersService } from '@backend/users/users.service';
import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  CreateGoalListRequest,
  CreateGoalRequest,
  GoalListToken,
  GoalToken,
  IGoal,
  IGoalList,
  UpdateGoalListRequest,
  UpdateGoalRequest,
} from '@shared/goals';
import { ImpactToken } from '@shared/impacts';
import { CUSTOMER_USER_ROLES, IUser, UserToken } from '@shared/types';
import { Equal, FindOptionsWhere, IsNull, Not } from 'typeorm';

import { GoalList } from './goal-list.entity';
import { Goal } from './goal.entity';
import { GoalsService } from './goals.service';

@Controller('goals')
export class GoalsController {
  constructor(
    private readonly goalsService: GoalsService,
    private readonly usersService: UsersService,
    private readonly accessService: AccessService,
  ) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async listGoals(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('archived', new DefaultValuePipe(false), ParseBoolPipe)
    archived?: boolean,
    @Query('userToken') userToken?: UserToken,
  ): Promise<{ user: IUser; goals: IGoal[] }> {
    const isSelf = !userToken || currentUser.token === userToken;
    if (!isSelf) {
      await this.accessService.assertUserReadAccess(
        userToken,
        currentUser.token,
      );
    }

    const user = await this.usersService.getByToken(
      userToken ?? currentUser.token,
    );
    if (!user) {
      throw new NotFoundException();
    }

    const isPersonalGoal: FindOptionsWhere<Goal> = {
      organizationToken: currentUser.organizationToken,
      userToken: user.token,
      archivedDate: archived ? Not(IsNull()) : IsNull(),
      isPublic: false,
    };
    const isAssignedGoal: FindOptionsWhere<Goal> = {
      organizationToken: currentUser.organizationToken,
      archivedDate: archived ? Not(IsNull()) : IsNull(),
      isPublic: true,
      assignedUsers: {
        token: user.token,
      },
    };
    const isFollowingGoal: FindOptionsWhere<Goal> = {
      organizationToken: currentUser.organizationToken,
      archivedDate: archived ? Not(IsNull()) : IsNull(),
      isPublic: true,
      followers: {
        token: user.token,
      },
    };

    const goals = await this.goalsService.find({
      where: isSelf
        ? [isPersonalGoal, isAssignedGoal, isFollowingGoal]
        : [isPersonalGoal, isAssignedGoal],
      relations: {
        user: true,
        author: true,
        assignedUsers: true,
        followers: true,
      },
      order: {
        createdDate: 'DESC',
      },
    });

    return { user, goals };
  }

  @Get('lists')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  goalLists(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('archived', new DefaultValuePipe(false), ParseBoolPipe)
    archived?: boolean,
  ): Promise<IGoalList[]> {
    const commonWhere: FindOptionsWhere<GoalList> = {
      archivedDate: archived ? Not(IsNull()) : IsNull(),
    };
    return this.goalsService.findLists({
      where: [
        {
          ...commonWhere,
          userToken: Equal(currentUser.token),
        },
        {
          ...commonWhere,
          followers: {
            token: Equal(currentUser.token),
          },
        },
      ],
    });
  }

  @Get('lists/:goalListToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  goalList(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalListToken') goalListToken: GoalListToken,
  ): Promise<IGoalList> {
    return this.goalsService.findOneList({
      where: {
        token: Equal(goalListToken),
        organizationToken: currentUser.organizationToken,
      },
      relations: ['user', 'goals', 'goals.assignedUsers', 'followers'],
    });
  }

  @Get('assigned')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async assignedGoals(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('userToken') userToken?: UserToken,
  ): Promise<IGoal[]> {
    const isSelf = !userToken || currentUser.token === userToken;
    if (!isSelf) {
      await this.accessService.assertUserReadAccess(
        userToken,
        currentUser.token,
      );
    }

    const user = await this.usersService.getByToken(
      userToken ?? currentUser.token,
    );
    if (!user) {
      throw new NotFoundException();
    }

    const isAssignedGoal: FindOptionsWhere<Goal> = {
      organizationToken: currentUser.organizationToken,
      archivedDate: IsNull(),
      assignedUsers: {
        token: user.token,
      },
    };
    return await this.goalsService.find({ where: isAssignedGoal });
  }

  @Get('select-search')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  selectGoalsSearch(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<IGoal[]> {
    return this.goalsService.getRelevantGoals(
      currentUser.token,
      currentUser.organizationToken,
    );
  }

  @Get('select-list-search')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  SelectGoalListsSearch(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<IGoalList[]> {
    return this.goalsService.findLists({
      where: {
        organizationToken: currentUser.organizationToken,
      },
    });
  }

  @Post('lists')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  createGoalList(
    @Body() createGoalListRequest: CreateGoalListRequest,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<IGoalList> {
    return this.goalsService.createGoalList(
      currentUser.token,
      createGoalListRequest,
    );
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  createGoal(
    @Body() createGoalRequest: CreateGoalRequest,
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IGoal> {
    return this.goalsService.createGoal(currentUser, createGoalRequest);
  }

  @Patch('lists/:goalListToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  updateGoalList(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalListToken') goalListToken: GoalListToken,
    @Body() updateGoalListRequest: UpdateGoalListRequest,
  ): Promise<IGoalList> {
    return this.goalsService.updateGoalList(
      currentUser.token,
      goalListToken,
      updateGoalListRequest,
    );
  }

  @Post('lists/:goalListToken/goals')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  addListGoal(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalListToken') goalListToken: GoalListToken,
    @Body('goalToken') goalToken: GoalToken,
  ): Promise<IGoalList> {
    return this.goalsService.addListGoal(
      currentUser.organizationToken,
      goalListToken,
      goalToken,
    );
  }

  @Delete('lists/:goalListToken/goals/:goalToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  removeListGoal(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalListToken') goalListToken: GoalListToken,
    @Param('goalToken') goalToken: GoalToken,
  ): Promise<IGoalList> {
    return this.goalsService.removeListGoal(
      currentUser.organizationToken,
      goalListToken,
      goalToken,
    );
  }

  @Put('lists/:goalListToken/sort')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  sortList(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalListToken') goalListToken: GoalListToken,
    @Body('sortedGoals') sortedGoals: GoalToken[],
  ): Promise<IGoalList> {
    return this.goalsService.sortList(
      goalListToken,
      currentUser.organizationToken,
      sortedGoals,
    );
  }

  @Post('lists/:goalListToken/archive')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  archiveList(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalListToken') goalListToken: GoalListToken,
  ): Promise<IGoalList> {
    return this.goalsService.archiveGoalList(
      goalListToken,
      currentUser.organizationToken,
    );
  }

  @Delete('lists/:goalListToken/archive')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  unarchiveList(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalListToken') goalListToken: GoalListToken,
  ): Promise<IGoalList> {
    return this.goalsService.unarchiveGoalList(
      goalListToken,
      currentUser.organizationToken,
    );
  }

  @Patch(':goalToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  updateGoal(
    @Body() updateGoalRequest: UpdateGoalRequest,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalToken') goalToken: GoalToken,
  ): Promise<IGoal> {
    return this.goalsService.updateGoal(
      currentUser.token,
      goalToken,
      updateGoalRequest,
    );
  }

  @Post(':goalToken/goals/supporting')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  addSupportingGoal(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalToken') goalToken: GoalToken,
    @Body('supportingGoal') supportingGoal: GoalToken,
  ): Promise<void> {
    return this.goalsService.addSupportingGoal(
      currentUser.organizationToken,
      goalToken,
      supportingGoal,
    );
  }

  @Post(':goalToken/archive')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  archiveGoal(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalToken') goalToken: GoalToken,
  ): Promise<IGoal> {
    return this.goalsService.archiveGoal(goalToken, currentUser.token);
  }

  @Delete(':goalToken/archive')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  unarchiveGoal(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalToken') goalToken: GoalToken,
  ): Promise<IGoal> {
    return this.goalsService.unarchiveGoal(goalToken, currentUser.token);
  }

  @Get('/entries/:impactToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async goalsForEntry(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('impactToken', ParseTokenPipe(Impact)) impactToken: ImpactToken,
  ): Promise<IGoal[]> {
    return await this.goalsService.goalsForEntry(currentUser, impactToken);
  }

  @Get(':goalToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async findOneGoal(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('goalToken') goalToken: GoalToken,
  ): Promise<{ goal: IGoal }> {
    const goal = await this.goalsService.authorizeForRead(
      goalToken,
      currentUser,
    );
    return { goal };
  }
}
