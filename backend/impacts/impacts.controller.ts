import { AccessService } from '@backend/access/access.service';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  ICustomerUserSnapshot,
  ISessionUserSnapshot,
} from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import {
  CronDayOfWeek,
  DEFAULT_TIMEZONE,
  createDailyCronAt,
  createWeeklyCronAt,
} from '@backend/common/scheduling';
import { Goal } from '@backend/goals/goal.entity';
import { ReactionsService } from '@backend/reactions/reactions.service';
import { ScheduledJob } from '@backend/scheduler/ScheduledJob';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseArrayPipe,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { IChatCompletion } from '@shared/completions';
import { GoalToken } from '@shared/goals';
import {
  ExportEntriesFormat,
  GetImpactFeedbackResponse,
  IImpact,
  IImpactTasksResponse,
  ISearchImpactsResults,
  ISuggestedEntry,
  ImpactToken,
  SuggestedEntryToken,
} from '@shared/impacts';
import { QuestionResponseToken } from '@shared/question_response';
import { QuestionToken } from '@shared/questions';
import {
  CUSTOMER_USER_ROLES,
  FeedbackVisibility,
  OrganizationToken,
  UserRole,
  UserToken,
  isOrganizationToken,
  isUserToken,
} from '@shared/types';
import { IS_PRODUCTION } from '@web/common/const';
import { parseISO } from 'date-fns';
import { Response } from 'express';

import { SlackSuggestionBuilder } from './SlackSuggestionBuilder';
import { ImpactEntryNotifications } from './impact_entry.notifications';
import { ImpactsService } from './impacts.service';
import { ImpactsSummaryService } from './impacts_summary.service';

@Controller('impacts')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER)
@UseInterceptors(ClassSerializerInterceptor)
export class ImpactsController {
  constructor(
    private readonly impactsService: ImpactsService,
    private readonly notifications: ImpactEntryNotifications,
    private readonly impactsSummaryService: ImpactsSummaryService,
    private readonly usersService: UsersService,
    private readonly reactionsService: ReactionsService,
    private readonly slackSuggestionBuilder: SlackSuggestionBuilder,
    private readonly accessService: AccessService,
  ) {}

  @Get('/goals/:goalToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async publicEntriesForGoal(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('goalToken', ParseTokenPipe(Goal)) goalToken: GoalToken,
  ): Promise<IImpact[]> {
    return await this.impactsService.publicEntriesForGoal(
      currentUser,
      goalToken,
    );
  }

  @Get('scribe')
  @Roles(...CUSTOMER_USER_ROLES)
  async findScribeEntries(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Query('searchMode') searchMode: 'direct-reports' | 'org-chart' | 'user',
    @Query('userToken') userToken?: UserToken,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ISearchImpactsResults> {
    if (!searchMode) {
      throw new BadRequestException();
    }
    if (searchMode !== 'user' && userToken) {
      throw new BadRequestException();
    }

    if (searchMode === 'user') {
      return await this.impactsService.findScribeEntriesByUser(
        currentUser,
        userToken,
        startDate,
        endDate,
      );
    }
    return await this.impactsService.findScribeEntries(
      currentUser,
      searchMode,
      startDate,
      endDate,
    );
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER)
  async findJournalEntries(
    @Query('skip') skip = 0,
    @Query('limit') limit = 100,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('userToken') userToken?: UserToken,
    @Query('startDate') startDate?: string,
  ): Promise<ISearchImpactsResults> {
    if (
      userToken !== null &&
      userToken !== undefined &&
      !isUserToken(userToken)
    ) {
      throw new BadRequestException();
    }

    if (userToken) {
      await this.accessService.assertUserReadAccess(
        userToken,
        currentUser.token,
      );
    }

    const impactUserToken = userToken ?? currentUser.token;
    const impactUser = await this.usersService.getByToken(impactUserToken);
    const impactUserManager = await this.usersService.getPrimaryManagerOf(
      impactUser,
    );
    const [impacts, total] = await this.impactsService.findByUser(
      skip,
      limit,
      impactUserToken,
      startDate ? new Date(startDate) : undefined,
    );
    const impactTokens = impacts.map((impactEntry) => impactEntry.token);
    const { reactionSummaryMap, userMap } =
      await this.reactionsService.createReactionSummaryMap(impactTokens);
    userMap[impactUserToken] = impactUser;
    if (impactUserManager) {
      userMap[impactUserManager.token] = impactUserManager;
    }
    userMap[currentUser.token] = currentUser;
    return {
      impacts,
      total,
      reactionSummaryMap,
      userMap,
    };
  }

  @Get('map')
  async getImpactEntryMap(
    @Query('impactTokens', ParseArrayPipe) impactTokens: ImpactToken[],
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    return await this.impactsService.createMap(impactTokens, currentUser.token);
  }

  @Post()
  @Roles(...CUSTOMER_USER_ROLES)
  async addJournalEntry(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('impact') impactAttributes: Partial<IImpact>,
    @Body('collaboratorTokens') collaboratorTokens?: UserToken[],
    @Body('relatedGoals') relatedGoals?: GoalToken[],
  ): Promise<IImpact> {
    return await this.impactsService.insert({
      userToken: currentUser.token,
      collaboratorTokens,
      impactAttributes,
      relatedGoals,
    });
  }

  @Get('slack/suggestion/:chatCompletionToken')
  getSuggestionFromCompletion(
    @Param('chatCompletionToken') chatCompletionToken: IChatCompletion['token'],
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    return this.slackSuggestionBuilder.buildSuggestionFromCompletion(
      chatCompletionToken,
      currentUser,
    );
  }

  @Get('slack/entry/:chatCompletionToken')
  getEntryFromCompletion(
    @Param('chatCompletionToken') chatCompletionToken: IChatCompletion['token'],
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    return this.slackSuggestionBuilder.buildEntryFromCompletion(
      chatCompletionToken,
      currentUser,
    );
  }

  @Post('suggestions')
  async suggestEntry(
    @Body('suggestedEntry') attributes: Partial<ISuggestedEntry>,
    @Body('userToken') userToken: UserToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('collaboratorTokens') collaboratorTokens?: UserToken[],
  ) {
    const user = await this.usersService.getOrganizationUser(
      userToken,
      currentUser.organizationToken,
    );
    if (!user) {
      throw new NotFoundException();
    }

    return await this.impactsService.insertUserSuggestedEntry(
      userToken,
      currentUser.token,
      collaboratorTokens,
      attributes,
    );
  }

  @Get('suggestions/:suggestedEntryToken')
  async getSuggestedEntry(
    @Param('suggestedEntryToken') suggestedEntryToken: SuggestedEntryToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<ISuggestedEntry> {
    const suggestion = await this.impactsService.getSuggestedEntry(
      suggestedEntryToken,
    );
    if (!suggestion || suggestion.user.token !== currentUser.token) {
      throw new NotFoundException();
    }

    return suggestion;
  }

  @Get('/tasks')
  async getOwnTasks(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<IImpactTasksResponse> {
    const tasks = await this.impactsService.getOwnTasks(currentUser.token);
    const impactTokens = tasks.map((task) => task.impact.token);
    const { reactionSummaryMap, userMap } =
      await this.reactionsService.createReactionSummaryMap(impactTokens);

    return {
      tasks,
      reactionSummaryMap,
      reactionsUserMap: userMap,
    };
  }

  @Patch(':impactToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async updateJournalEntry(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('impactToken') impactToken: ImpactToken,
    @Body('impact') impactAttributes: Partial<IImpact>,
    @Body('collaboratorTokens') collaboratorTokens: UserToken[],
    @Body('relatedGoals') relatedGoals?: GoalToken[],
  ): Promise<IImpact> {
    const impact = await this.impactsService.getByToken(impactToken, {
      user: true,
    });
    if (impact.user.token !== currentUser.token) {
      throw new NotFoundException();
    }

    return await this.impactsService.update(
      impactToken,
      impactAttributes,
      collaboratorTokens,
      relatedGoals,
    );
  }

  @Get(':impactToken')
  async getImpact(
    @Param('impactToken') impactToken: ImpactToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    await this.assertAccess(impactToken, currentUser);
    return await this.impactsService.getByToken(impactToken);
  }

  @Get(':impactToken/full')
  async getFullImpact(
    @Param('impactToken') impactToken: ImpactToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    await this.assertAccess(impactToken, currentUser);
    return await this.impactsService.getFullImpact(
      impactToken,
      currentUser.token,
    );
  }

  @Delete(':impactToken')
  async deleteImpact(
    @Param('impactToken') impactToken: ImpactToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const impact = await this.impactsService.getByToken(impactToken);
    if (impact.user.token !== currentUser.token) {
      throw new NotFoundException();
    }

    return await this.impactsService.delete(impactToken);
  }

  @Put(':impactToken/feedback')
  async upsertImpactFeedback(
    @Param('impactToken') impactToken: ImpactToken,
    @Body('responses')
    responses: Array<{
      token?: QuestionResponseToken;
      questionToken: QuestionToken;
      text: string;
      visibility: FeedbackVisibility;
    }>,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    await this.assertAccess(impactToken, currentUser);
    const impact = await this.impactsService.getByToken(impactToken);

    await this.impactsService.upsertImpactFeedback(
      impact,
      responses,
      currentUser,
    );

    return await this.impactsService.getImpactFeedbackByUser(
      impactToken,
      currentUser.token,
    );
  }

  @Get(':impactToken/feedback')
  async getImpactFeedbackForUser(
    @Param('impactToken') impactToken: ImpactToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<GetImpactFeedbackResponse> {
    await this.assertAccess(impactToken, currentUser);
    const feedback = await this.impactsService.getImpactFeedbackByUser(
      impactToken,
      currentUser.token,
    );
    return { feedback };
  }

  /**
   * Endpoint is intended for manual testing purposes only
   */
  @Get('notifications/sendInactivityNotificationsToManagers')
  async manualSendManagerInactivityNotifications(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    if (currentUser.role !== UserRole.SUPER || IS_PRODUCTION) {
      throw new NotFoundException();
    }

    await this.impactsService.sendInactivityNotificationsToManagers();
  }

  /**
   * Endpoint is intended for manual testing purposes only
   */
  @Post('notifications/:userToken/sendInactivityToManager')
  async sendInactivityToManager(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ) {
    if (currentUser.role !== UserRole.SUPER || IS_PRODUCTION) {
      throw new NotFoundException();
    }
    const manager = await this.usersService.getByToken(userToken);
    const reports = await this.usersService.getReports(
      userToken,
      currentUser.organizationToken,
    );
    if (!manager || reports.length === 0) {
      throw new BadRequestException('User has no reports');
    }

    await this.notifications.sendInactivityToManager(manager, reports);
  }

  /**
   * Endpoint is intended for manual testing purposes only
   */
  @Get('notifications/sendImpactFeedbackReminderNotifications')
  async sendImpactFeedbackReminder(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    if (currentUser.role !== UserRole.SUPER || IS_PRODUCTION) {
      throw new NotFoundException();
    }
    await this.impactsService.sendFeedbackRequestReminders();
  }

  @Get('notifications/sendManagerWeeklyImpactTrackerSummary')
  async sendManagerWeeklySummary(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('organizationToken') organizationToken: string,
    @Query('fromDate') rawFromDate: string,
    @Query('toDate') rawToDate: string,
  ) {
    if (currentUser.role !== UserRole.SUPER || IS_PRODUCTION) {
      throw new NotFoundException();
    }
    if (organizationToken == '' || !isOrganizationToken(organizationToken)) {
      throw new BadRequestException('Missing or invalid organizationToken');
    }
    const fromDate = parseISO(rawFromDate);
    if (isNaN(fromDate.getTime())) {
      throw new BadRequestException('Invalid fromDate');
    }

    const toDate = parseISO(rawToDate);
    if (isNaN(toDate.getTime())) {
      throw new BadRequestException('Invalid toDate');
    }
    await this.impactsSummaryService.sendManagerWeeklySummary(
      organizationToken,
      fromDate,
      toDate,
    );
  }

  @Get('notifications/sendManagerWeeklyImpactTrackerSummary/broadcast')
  async sendManagerWeeklySummaryBroadcast(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    if (currentUser.role !== UserRole.SUPER || IS_PRODUCTION) {
      throw new NotFoundException();
    }
    await this.impactsSummaryService.sendOrganizationManagerWeeklySummary();
  }

  @Post('notifications/:organizationToken/sendCreateReminderNotifications')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER)
  async sendOrgCreateReminders(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ) {
    await this.impactsService.sendCreateReminderNotifications(
      organizationToken,
    );
  }

  @Get('export/entries')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async exportEntries(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Res() res: Response,
    @Query('start') startDate: Date,
    @Query('end') endDate: Date,
    @Query('format') rawExportEntriesFormat: ExportEntriesFormat,
    @Query('user') userToken?: UserToken,
  ) {
    const exportEntriesFormat =
      rawExportEntriesFormat.toUpperCase() as ExportEntriesFormat;

    const userTokens = [];
    if (!userToken) {
      userTokens.push(currentUser.token);
    } else {
      userTokens.push(userToken);
    }

    const { name, contents } = await this.impactsService.generateExport(
      currentUser,
      userTokens,
      startDate,
      endDate,
      exportEntriesFormat,
    );

    if (exportEntriesFormat === ExportEntriesFormat.XLSX) {
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Length': contents.byteLength,
        'Content-Disposition': `attachment; filename="${name}.xlsx"`,
      });
      res.end(contents);
    } else if (exportEntriesFormat === ExportEntriesFormat.JSON) {
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${name}.json"`,
      });
      res.end(contents);
    } else {
      throw new BadRequestException();
    }
  }

  @ScheduledJob({ cron: createDailyCronAt(13), tz: DEFAULT_TIMEZONE })
  async sendImpactFeedbackReminders() {
    await this.impactsService.sendFeedbackRequestReminders();
  }

  // This report is intentially 4 days after the creation reminder
  @ScheduledJob({
    cron: createWeeklyCronAt(CronDayOfWeek.TUESDAY, 13),
    tz: DEFAULT_TIMEZONE,
  })
  async sendManagerInactivityNotifications() {
    await this.impactsService.sendInactivityNotificationsToManagers();
  }

  @ScheduledJob({
    cron: createWeeklyCronAt(CronDayOfWeek.FRIDAY, 15),
    tz: DEFAULT_TIMEZONE,
  })
  async sendManagerWeeklySummaries() {
    await this.impactsSummaryService.sendOrganizationManagerWeeklySummary();
  }

  @ScheduledJob({
    cron: createWeeklyCronAt(CronDayOfWeek.FRIDAY, 13),
    tz: DEFAULT_TIMEZONE,
  })
  async sendCreateReminders() {
    await this.impactsService.sendCreateReminderNotifications();
  }

  private async assertAccess(
    impactToken: ImpactToken,
    currentUser: ISessionUserSnapshot,
  ) {
    const { impact, canAccess } = await this.impactsService.canAccess(
      impactToken,
      currentUser,
    );
    if (!impact) {
      throw new NotFoundException();
    }
    if (!canAccess) {
      throw new ForbiddenException();
    }

    return impact;
  }
}
