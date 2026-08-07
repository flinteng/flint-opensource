import { AccessService } from '@backend/access/access.service';
import {
  CurrentUser,
  CustomerUser,
} from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import { FeaturesService } from '@backend/features/features.service';
import { QuestionsService } from '@backend/questions/questions.service';
import {
  BadRequestException,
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
  Res,
  UseGuards,
} from '@nestjs/common';
import { Feature } from '@shared/features';
import { IQuestionResponse } from '@shared/question_response';
import { IQuestion, QuestionToken } from '@shared/questions';
import { ScheduledEventUpdate } from '@shared/scheduled_event';
import {
  IListSurveysResponse,
  ISurveyCycle,
  ISurveyCycleTeamsResponse,
  ISurveyParticipant,
  ISurveySummaryResponse,
  ITeamSurveySummaryResponse,
  SurveyCycleToken,
  SurveyExportType,
  SurveyParticipantToken,
  SurveyRecurrence,
  SurveySectionType,
  SurveyType,
} from '@shared/surveys';
import {
  CUSTOMER_ADMIN_ROLES,
  CUSTOMER_USER_ROLES,
  IUser,
  UserToken,
} from '@shared/types';
import { IS_PRODUCTION } from '@web/common/const';
import archiver from 'archiver';
import { Response } from 'express';
import { set } from 'lodash';
import { Equal, IsNull, Not } from 'typeorm';

import { SurveyCycleExportService } from './survey-cycle-export.service';
import { SurveyCycle } from './survey-cycle.entity';
import { SurveyCyclesService } from './survey-cycles.service';

@Controller('survey-cycles')
export class SurveyCyclesController {
  constructor(
    private readonly surveyCyclesService: SurveyCyclesService,
    private readonly surveyCycleExportService: SurveyCycleExportService,
    private readonly questionsService: QuestionsService,
    private readonly accessService: AccessService,
    private readonly featuresService: FeaturesService,
  ) {}

  @Get('list')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  surveyList(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IListSurveysResponse> {
    return this.surveyCyclesService.listRelevant(
      currentUser.token,
      currentUser.organizationToken,
    );
  }

  @Get('checkins')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  teamCheckins(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<ISurveyParticipant[]> {
    return this.surveyCyclesService.getTeamCheckins(currentUser.token);
  }

  @Get('admin/list')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  adminSurveyList(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IListSurveysResponse> {
    return this.surveyCyclesService.listAll(currentUser.organizationToken);
  }

  @Get(':userToken/latest-checkin')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async latestCheckin(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ): Promise<{ participant: ISurveyParticipant | null }> {
    const participant = await this.surveyCyclesService.findOneParticipant({
      where: {
        userToken: Equal(userToken),
        submittedDate: Not(IsNull()),
        cycle: {
          type: SurveyType.CHECK_IN,
        },
      },
      order: {
        createdDate: 'DESC',
      },
      relations: {
        cycle: true,
      },
    });
    if (participant) {
      await this.accessService.assertUserReadAccess(
        participant.userToken,
        currentUser.token,
      );
    }

    return { participant };
  }

  @Get('participants/:participantToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async surveyParticipant(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('participantToken') participantToken: SurveyParticipantToken,
  ): Promise<{ participant: ISurveyParticipant | null }> {
    const participant = await this.surveyCyclesService.findOneParticipant({
      where: {
        token: Equal(participantToken),
        submittedDate: Not(IsNull()),
      },
      order: {
        createdDate: 'DESC',
      },
      relations: {
        cycle: {
          questions: {
            scale: true,
          },
        },
        user: true,
        responses: true,
      },
    });
    if (participant) {
      await this.accessService.assertUserReadAccess(
        participant.userToken,
        currentUser.token,
      );
    }

    return { participant };
  }

  @Get(':surveyCycleToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async get(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
  ): Promise<ISurveyCycle> {
    const cycle = await this.surveyCyclesService.getCycleDetails(
      surveyCycleToken,
    );
    if (!cycle || cycle.organizationToken !== currentUser.organizationToken) {
      throw new NotFoundException();
    }

    if (cycle.anonymous) {
      cycle.participants.forEach((participant: ISurveyParticipant) => {
        participant.responses = [];
        set(participant, 'createdDate', undefined);
        set(participant, 'updatedDate', undefined);
        set(participant, 'submittedDate', undefined);
      });
    }

    return cycle;
  }

  @Get(':surveyCycleToken/team')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  teamSurveySummary(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
  ): Promise<ITeamSurveySummaryResponse> {
    return this.surveyCyclesService.getTeamSummary(
      surveyCycleToken,
      currentUser.token,
      currentUser.organizationToken,
    );
  }

  @Get(':surveyCycleToken/team/:userToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  teamSurveySummaryForManager(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Param('userToken') userToken: UserToken,
  ): Promise<ITeamSurveySummaryResponse> {
    return this.surveyCyclesService.getTeamSummary(
      surveyCycleToken,
      currentUser.token,
      currentUser.organizationToken,
      userToken,
    );
  }

  @Get(':surveyCycleToken/teams/')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  adminTeams(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
  ): Promise<ISurveyCycleTeamsResponse> {
    return this.surveyCyclesService.getTeamSummaries(
      surveyCycleToken,
      currentUser.organizationToken,
    );
  }

  @Get(':surveyCycleToken/summary')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async surveySummary(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
  ): Promise<ISurveySummaryResponse> {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.getSummary(surveyCycleToken);
  }

  @Put(':surveyCycleToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async update(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Body('startEvent') startEvent: ScheduledEventUpdate,
    @Body('reminderEvent') reminderEvent: ScheduledEventUpdate | null,
    @Body('finalReminderEvent') finalReminderEvent: ScheduledEventUpdate | null,
    @Body('endEvent') endEvent: ScheduledEventUpdate,
    @Body('anonymous', new DefaultValuePipe(false), ParseBoolPipe)
    anonymous: boolean,
    @Body('recurrence') recurrence: SurveyRecurrence | null,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.update(
      surveyCycleToken,
      startEvent,
      reminderEvent,
      finalReminderEvent,
      endEvent,
      anonymous,
      recurrence,
    );
  }

  @Put(':surveyCycleToken/name')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async updateSurveyName(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Body('name') name: string,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.updateName(surveyCycleToken, name);
  }

  @Delete(':surveyCycleToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async remove(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    await this.surveyCyclesService.remove(surveyCycleToken);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async createSurvey(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Body('name') name: string,
    @Body('anonymous', new DefaultValuePipe(false), ParseBoolPipe)
    anonymous: boolean,
  ): Promise<ISurveyCycle> {
    return await this.surveyCyclesService.create({
      name,
      anonymous,
      owner: currentUser,
      type: SurveyType.BASIC,
    });
  }

  @Post('check-in')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async createCheckIn(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Body('name') name: string,
  ): Promise<ISurveyCycle> {
    return await this.surveyCyclesService.create({
      name,
      anonymous: false,
      owner: currentUser,
      type: SurveyType.CHECK_IN,
    });
  }

  @Post(':surveyCycleToken/rerun')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async runSurveyCycleAgain(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken', ParseTokenPipe(SurveyCycle))
    token: SurveyCycleToken,
  ) {
    await this.assertAccess(token, currentUser);
    return await this.surveyCyclesService.runSurveyCycleAgain(
      token,
      currentUser,
    );
  }

  @Post(':surveyCycleToken/participants')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async addParticipants(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Body('participant') participant: UserToken,
    @Body('includeTeam', ParseBoolPipe) includeTeam: boolean,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.addParticipants(
      surveyCycleToken,
      participant,
      includeTeam,
    );
  }

  @Delete(':surveyCycleToken/participants/:participantToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async removeParticipant(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Param('participantToken') participantToken: SurveyParticipantToken,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.removeParticipant(
      surveyCycleToken,
      participantToken,
    );
  }

  @Put(':surveyCycleToken/start')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async startCycle(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.startCycle(surveyCycleToken, true);
  }

  @Put(':surveyCycleToken/end')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async endCycle(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.endCycle(surveyCycleToken, true);
  }

  @Post(':surveyCycleToken/responses')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  submitResponses(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Body('responses') responses: IQuestionResponse[],
  ) {
    return this.surveyCyclesService.submitResponses(
      surveyCycleToken,
      currentUser.token,
      responses,
    );
  }

  @Post(':surveyCycleToken/participants/:surveyParticipantToken/mockResponses')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  mockResponses(
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Param('surveyParticipantToken')
    surveyParticipantToken: SurveyParticipantToken,
  ) {
    if (IS_PRODUCTION) {
      throw new BadRequestException();
    }

    return this.surveyCyclesService.mockResponses(
      surveyCycleToken,
      surveyParticipantToken,
    );
  }

  @Get(':surveyCycleToken/details')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  getOwnDetails(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
  ) {
    return this.surveyCyclesService.getParticipantDetails(
      surveyCycleToken,
      currentUser.token,
    );
  }

  @Put(':surveyCycleToken/questions/positions')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sortSurveyQuestions(
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Body() questionPositions: Record<QuestionToken, number>,
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.sortSurveyQuestions(
      surveyCycleToken,
      currentUser.organizationToken,
      questionPositions,
    );
  }

  @Post(':surveyCycleToken/questions')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async addQuestion(
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Body() questionAttributes: Partial<IQuestion>,
    @CurrentUser() currentUser: IUser,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.addQuestion(
      surveyCycleToken,
      questionAttributes,
    );
  }

  @Post(':surveyCycleToken/questions/:questionToken/clone')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async cloneQuestion(
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Param('questionToken') questionToken: QuestionToken,
    @CurrentUser() currentUser: IUser,
  ): Promise<IQuestion> {
    await this.assertAccess(surveyCycleToken, currentUser);
    return (await this.surveyCyclesService.cloneQuestion(
      surveyCycleToken,
      questionToken,
    )) as any;
  }

  @Patch(':surveyCycleToken/questions/:questionToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async updateQuestion(
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Param('questionToken') questionToken: QuestionToken,
    @Body() questionAttributes: Partial<IQuestion>,
    @CurrentUser() currentUser: IUser,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.questionsService.update(
      questionToken,
      questionAttributes,
    );
  }

  @Delete(':surveyCycleToken/questions/:questionToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async deleteQuestion(
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Param('questionToken') questionToken: QuestionToken,
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.deleteSurveyQuestion(
      surveyCycleToken,
      currentUser.organizationToken,
      questionToken,
    );
  }

  @Put(':surveyCycleToken/sections/positions')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sortSurveySections(
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Body('sortedSections')
    sortedSections: ISurveyCycle['sortedSections'],
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.sortSurveySections(
      surveyCycleToken,
      currentUser.organizationToken,
      sortedSections,
    );
  }

  @Post(':surveyCycleToken/sections')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async addSurveySection(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Body('surveySection') surveySection: SurveySectionType,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.addSurveySection(
      surveyCycleToken,
      surveySection,
    );
  }

  @Delete(':surveyCycleToken/sections/:surveySection')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async deleteSurveySection(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Param('surveySection') surveySection: SurveySectionType,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    return await this.surveyCyclesService.deleteSurveySection(
      surveyCycleToken,
      currentUser.organizationToken,
      surveySection,
    );
  }

  @Get(':surveyCycleToken/export/all-runs-packets')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async exportAllRunsPackets(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Res() res: Response,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    const cycle = await this.surveyCyclesService.findOne({
      where: {
        token: Equal(surveyCycleToken),
        organizationToken: Equal(currentUser.organizationToken),
      },
      relations: { participants: true },
    });

    res.set('Content-Type', 'application/zip');
    res.set(
      'Content-Disposition',
      `attachment; filename="${cycle.name}_all_packets.zip"`,
    );

    const archive = archiver('zip', { zlib: { level: 6 } });
    archive.pipe(res);

    const fileInfos =
      await this.surveyCycleExportService.generateAllRunsExports(
        surveyCycleToken,
        currentUser.organizationToken,
      );
    for (const fileInfo of fileInfos) {
      archive.append(fileInfo.stream, {
        name: `${fileInfo.folder}/${fileInfo.name}`,
      });
    }

    await archive.finalize();
  }

  @Get(':surveyCycleToken/export/packets')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async exportAllPackets(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Res() res: Response,
  ) {
    await this.assertAccess(surveyCycleToken, currentUser);
    const cycle = await this.surveyCyclesService.findOne({
      where: {
        token: Equal(surveyCycleToken),
        organizationToken: Equal(currentUser.organizationToken),
      },
      relations: { participants: true },
    });
    if (!cycle?.participants?.length) {
      throw new BadRequestException();
    }

    res.set('Content-Type', 'application/zip');
    res.set(
      'Content-Disposition',
      `attachment; filename="${cycle.name}_packets.zip"`,
    );

    const archive = archiver('zip', { zlib: { level: 6 } });
    archive.pipe(res);

    for (const participant of cycle.participants) {
      try {
        const fileInfo =
          await this.surveyCycleExportService.generateParticipantExport(
            surveyCycleToken,
            participant.userToken,
          );
        archive.append(fileInfo.stream, { name: fileInfo.name });
      } catch {
        // skip participants with no exportable content
      }
    }

    await archive.finalize();
  }

  @Get(':surveyCycleToken/export/:surveyExportType')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async exportRatingResponses(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('surveyCycleToken') surveyCycleToken: SurveyCycleToken,
    @Param('surveyExportType') rawSurveyExportType: SurveyExportType,
    @Res() res: Response,
    @Query('byTeam', new DefaultValuePipe(false), ParseBoolPipe)
    byTeam?: boolean,
  ) {
    const surveyExportType =
      rawSurveyExportType.toUpperCase() as SurveyExportType;
    await this.assertAccess(surveyCycleToken, currentUser);
    if (surveyExportType === SurveyExportType.ENGAGEMENT) {
      const enableEngagementResults = await this.featuresService.booleanValue(
        Feature.ENABLE_ENGAGEMENT_RESULTS,
        currentUser.organizationToken,
      );
      if (!enableEngagementResults) {
        throw new BadRequestException();
      }
    }

    const { name, contents } =
      await this.surveyCyclesService.generateSurveyExport(
        surveyCycleToken,
        currentUser.organizationToken,
        surveyExportType,
        byTeam,
      );

    const labelMap: Record<SurveyExportType, string> = {
      [SurveyExportType.RATINGS]: 'Rating_Responses',
      [SurveyExportType.QUALITATIVE]: 'Qualitative_Responses',
      [SurveyExportType.INDIVIDUAL]: 'Individual_Responses',
      [SurveyExportType.TRENDS]: 'Trends',
      [SurveyExportType.ENGAGEMENT]: 'Engagement',
    };

    if (surveyExportType === SurveyExportType.ENGAGEMENT) {
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Length': contents.byteLength,
        'Content-Disposition': `attachment; filename="${name}_${
          labelMap[surveyExportType]
        }${byTeam ? '_by_Team' : ''}.xlsx"`,
      });
      res.end(contents);
    } else {
      res.set('Content-Type', `text/plain'`);
      res.set(
        'Content-Disposition',
        `attachment; filename="${name}_${labelMap[surveyExportType]}.csv"`,
      );
      res.send(contents);
    }
  }

  private async assertAccess(surveyCycleToken: SurveyCycleToken, user: IUser) {
    const hasAccess = await this.surveyCyclesService.canAccess(
      surveyCycleToken,
      user,
    );

    if (!hasAccess) {
      throw new NotFoundException();
    }
  }
}
