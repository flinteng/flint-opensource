import { AccessService } from '@backend/access/access.service';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { InternalGuard } from '@backend/auth/internal_guard';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  ICustomerUserSnapshot,
  ISessionUserSnapshot,
} from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import { mockResponses } from '@backend/common/mockTemplateResponses';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import { ReflectionsService } from '@backend/reflections/reflections.service';
import { UpwardReviewsService } from '@backend/upward-reviews/upward-reviews.service';
import { User } from '@backend/users/user.entity';
import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Res,
  StreamableFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { QuestionType } from '@shared/QuestionType';
import { DAY_IN_MILLISECONDS } from '@shared/constants';
import { EventSource } from '@shared/events';
import {
  IRankOption,
  isMultipleChoiceQuestion,
  isOpenEndedQuestion,
  isRankQuestion,
  isRatingQuestion,
} from '@shared/questions';
import {
  GetReflectionResponse,
  IReflection,
  ReflectionResponseInput,
  ReflectionToken,
  UpdateReflectionRequest,
} from '@shared/reflections';
import {
  DashboardRowFilter,
  GetManagerReviewResponse,
  IReviewCycle,
  IReviewCycleDashboardRow,
  IReviewCycleParticipantSummary,
  IReviewCycleStatus,
  IReviewCycleTeamSummary,
  IReviewCycleUserDashboardSummary,
  ReconcileManagerReviewsRequest,
  ReviewCycleBatchEventToken,
  ReviewCycleComponentType,
  ReviewCycleEventType,
  ReviewCycleToken,
  Trigger,
  UpdateCycleReflectionRequest,
  UpdateCycleReflectionResponse,
  UpdateReviewCycleNotificationsRequest,
} from '@shared/review-cycles';
import { IAutoScheduledEventUpdate } from '@shared/scheduled_event';
import {
  CUSTOMER_ADMIN_ROLES,
  CUSTOMER_USER_ROLES,
  UserRole,
  UserToken,
} from '@shared/types';
import archiver from 'archiver';
import { Response } from 'express';
import { sample, shuffle, times } from 'lodash';
import { Equal, MoreThanOrEqual } from 'typeorm';

import { ReviewCycleBatchEvent } from './review-cycle-batch-event.entity';
import { ReviewCycleExportService } from './review-cycle-export.service';
import { ReviewCycle } from './review-cycle.entity';
import { ReviewCyclesService } from './review-cycles.service';
import { ReviewsService } from './review.service';

@Controller('review-cycles')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_ADMIN_ROLES)
@UseInterceptors(ClassSerializerInterceptor)
export class ReviewCyclesController {
  constructor(
    private readonly reviewCyclesService: ReviewCyclesService,
    private readonly reflectionsService: ReflectionsService,
    private readonly reviewsService: ReviewsService,
    private readonly reviewCycleExportService: ReviewCycleExportService,
    private readonly questionSetsService: QuestionSetsService,
    private readonly accessService: AccessService,
    private readonly upwardReviewsService: UpwardReviewsService,
  ) {}

  @Post(':reviewCycleToken/close')
  @Roles(UserRole.HR_ADMIN)
  async closeCycle(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
  ) {
    await this.reviewCyclesService.closeCycle({
      reviewCycleToken,
      organizationToken: currentUser.organizationToken,
      undo: false,
    });
  }

  @Post(':reviewCycleToken/reopen')
  @Roles(UserRole.HR_ADMIN)
  async reopenCycle(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
  ) {
    await this.reviewCyclesService.closeCycle({
      reviewCycleToken,
      organizationToken: currentUser.organizationToken,
      undo: true,
    });
  }

  @Delete(':reviewCycleToken')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async deleteCycle(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    await this.reviewCyclesService.deleteCycle(
      reviewCycleToken,
      currentUser.organizationToken,
    );
  }

  @Get(':reviewCycleToken/participants/:participantToken/packet')
  @Roles(UserRole.HR_ADMIN)
  async downloadExport(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Param('participantToken', ParseTokenPipe(User))
    participantToken: UserToken,
    @Query('download')
    download: boolean | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const exportFile = await this.reviewCycleExportService.generateExport(
      currentUser,
      reviewCycleToken,
      participantToken,
    );

    const disposition = download ? 'attachment' : 'inline';
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="${exportFile.name}"`,
    });
    return new StreamableFile(exportFile.stream, {
      type: 'application/pdf',
    });
  }

  @Get(
    ':reviewCycleToken/participants/:participantToken/upward-feedback-packet',
  )
  @Roles(UserRole.HR_ADMIN)
  async downloadUpwardFeedbackExport(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Param('participantToken', ParseTokenPipe(User))
    participantToken: UserToken,
    @Query('download')
    download: boolean | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const exportFile =
      await this.reviewCycleExportService.generateUpwardFeedbackExport(
        currentUser,
        reviewCycleToken,
        participantToken,
      );

    const disposition = download ? 'attachment' : 'inline';
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="${exportFile.name}"`,
    });
    return new StreamableFile(exportFile.stream, {
      type: 'application/pdf',
    });
  }

  @Get(':reviewCycleToken/reflection/:receiverToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async getUserManagerReview(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Param('receiverToken', ParseTokenPipe(User))
    receiverToken: UserToken,
  ): Promise<GetManagerReviewResponse> {
    return await this.reviewsService.getUserManagerReview(
      currentUser,
      reviewCycleToken,
      receiverToken,
    );
  }

  @Get()
  @UseGuards(RolesGuard)
  listAll(@CurrentUser() currentUser: ISessionUserSnapshot) {
    return this.reviewCyclesService.listAll(currentUser.organizationToken);
  }

  @Get('list')
  @Roles(...CUSTOMER_USER_ROLES)
  async listForManager(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('userToken') userToken?: UserToken,
  ) {
    const reviewCycles = await this.reviewCyclesService.listRelevantCycles(
      currentUser,
      userToken ?? currentUser.token,
    );
    return reviewCycles;
  }

  @Post()
  @Roles(...CUSTOMER_ADMIN_ROLES)
  createCycle(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('name') name: string,
  ): Promise<IReviewCycle> {
    return this.reviewCyclesService.createCycle(
      name,
      currentUser.organizationToken,
    );
  }

  @Post(':reviewCycleToken/rerun')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  runCycleAgain(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ): Promise<IReviewCycle> {
    return this.reviewCyclesService.runCycleAgain(
      reviewCycleToken,
      currentUser.organizationToken,
    );
  }

  @Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER)
  @Put('reflections/:token')
  async updateCycleReflection(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('token') token: ReflectionToken,
    @Body() request: UpdateCycleReflectionRequest,
  ): Promise<UpdateCycleReflectionResponse> {
    const response = await this.reviewsService.updateCycleReflection(
      currentUser,
      token,
      request,
      EventSource.WEB,
    );
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Get('latest')
  @Roles(...CUSTOMER_USER_ROLES)
  async getLatestParticipantSummary(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('userToken') userToken?: UserToken,
  ): Promise<IReviewCycleParticipantSummary | false> {
    const viewingUserToken = userToken ?? currentUser.token;
    if (userToken) {
      await this.accessService.assertUserReadAccess(
        viewingUserToken,
        currentUser.token,
      );
    }

    const sixWeeksAgo = new Date(Date.now() - DAY_IN_MILLISECONDS * 7 * 6);
    const latestReviewCycle = await this.reviewCyclesService.findOne({
      where: {
        organizationToken: Equal(currentUser.organizationToken),
        participants: {
          token: Equal(viewingUserToken),
        },
        startedDate: MoreThanOrEqual(sixWeeksAgo),
      },
      relations: {
        participants: true,
      },
      order: {
        startedDate: 'DESC',
      },
    });
    if (!latestReviewCycle) {
      return false;
    }

    return await this.reviewCyclesService.getParticipantSummary(
      latestReviewCycle.token,
      viewingUserToken,
      currentUser.organizationToken,
    );
  }

  @Roles(...CUSTOMER_ADMIN_ROLES)
  @Post(':reviewCycleToken/reviews/reconcile')
  async reconcileManagerReviews(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Body() request: ReconcileManagerReviewsRequest,
  ) {
    return await this.reviewsService.reconcileManagerReviews(
      currentUser,
      reviewCycleToken,
      request.dryRun,
    );
  }

  @Roles(...CUSTOMER_ADMIN_ROLES)
  @Get(':reviewCycleToken/export')
  async exportReviewCycle(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Res() res: Response,
  ) {
    const reviewCycle = await this.reviewCyclesService.findOne({
      where: {
        token: Equal(reviewCycleToken),
        organizationToken: Equal(currentUser.organizationToken),
      },
    });
    if (!reviewCycle) {
      throw new BadRequestException();
    }

    res.set('Content-Type', 'text/plain');
    res.set(
      'Content-Disposition',
      `attachment; filename="${reviewCycle.name}_Export.csv"`,
    );
    const csvExport = await this.reviewCyclesService.generateExport(
      reviewCycle,
    );
    res.send(csvExport);
  }

  @Roles(UserRole.HR_ADMIN)
  @Get(':reviewCycleToken/export/packets')
  async exportAllPackets(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Res() res: Response,
  ) {
    const reviewCycle = await this.reviewCyclesService.findOne({
      where: {
        token: Equal(reviewCycleToken),
        organizationToken: Equal(currentUser.organizationToken),
      },
      relations: { participants: true },
    });
    if (!reviewCycle?.participants?.length) {
      throw new BadRequestException();
    }

    res.set('Content-Type', 'application/zip');
    res.set(
      'Content-Disposition',
      `attachment; filename="${reviewCycle.name}_packets.zip"`,
    );

    const archive = archiver('zip', { zlib: { level: 6 } });
    archive.pipe(res);

    for (const participant of reviewCycle.participants) {
      try {
        const fileInfo = await this.reviewCycleExportService.generateExport(
          currentUser,
          reviewCycleToken,
          participant.token,
          { skipIfEmpty: true },
        );
        archive.append(fileInfo.stream, { name: fileInfo.name });
      } catch {
        // skip participants with no reviewable content
      }
    }

    if (reviewCycle.upwardReviewCycleEnabled) {
      const upwardReviews = await this.upwardReviewsService.find({
        where: { reviewCycleToken: Equal(reviewCycleToken) },
        relations: { user: true },
      });
      for (const upwardReview of upwardReviews) {
        try {
          const fileInfo =
            await this.reviewCycleExportService.generateUpwardFeedbackExport(
              currentUser,
              reviewCycleToken,
              upwardReview.user.token,
              { skipIfEmpty: true },
            );
          archive.append(fileInfo.stream, {
            name: `Upward Feedback/${fileInfo.name}`,
          });
        } catch {
          // skip participants whose upward feedback packet cannot be generated
        }
      }
    }

    await archive.finalize();
  }

  @Get(':reviewCycleToken/manager')
  getManagerReview(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
  ) {}

  @Get(':reviewCycleToken/adminTeamDashboard')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  adminTeamDashboard(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
  ): Promise<Record<UserToken, IReviewCycleTeamSummary>> {
    return this.reviewCyclesService.adminTeamDashboard(
      reviewCycleToken,
      currentUser.organizationToken,
    );
  }

  @Get(':reviewCycleToken')
  @Roles(...CUSTOMER_USER_ROLES)
  get(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return this.reviewCyclesService.findOne({
      where: {
        organizationToken: currentUser.organizationToken,
        token: reviewCycleToken,
      },
      relations: {
        batchEvents: {
          scheduledEvent: true,
        },
        events: {
          event: true,
        },
        participants: true,
      },
    });
  }

  @Patch(':reviewCycleToken')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  update(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Body() reviewCycle: IReviewCycle,
  ) {
    return this.reviewCyclesService.update(
      reviewCycleToken,
      currentUser.organizationToken,
      reviewCycle,
    );
  }

  @Put(':reviewCycleToken/start')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async startReviewCycle(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    await this.reviewCyclesService.startReviewCycle(
      reviewCycleToken,
      currentUser.organizationToken,
      Trigger.MANUAL,
    );
  }

  @Put(':reviewCycleToken/send-cycle-introduction')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sendCycleIntroduction(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    await this.reviewCyclesService.sendCycleIntroduction(
      reviewCycleToken,
      currentUser.organizationToken,
      Trigger.MANUAL,
    );
  }

  @Put(':reviewCycleToken/peerReviewCycle')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  startPeerReviewCycle(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return this.reviewCyclesService.startPeerReviewCycle(
      reviewCycleToken,
      currentUser.organizationToken,
      Trigger.MANUAL,
    );
  }

  @Put(':reviewCycleToken/upwardReviewCycle')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  startUpwardReviewCycle(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return this.reviewCyclesService.startUpwardReviewCycle(
      reviewCycleToken,
      currentUser.organizationToken,
      Trigger.MANUAL,
    );
  }

  @Put(':reviewCycleToken/send-peer-approval-reminders')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sendPeerApprovalReminders(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return await this.reviewCyclesService.sendPeerApprovalReminders(
      reviewCycleToken,
      currentUser.organizationToken,
    );
  }

  @Put(':reviewCycleToken/send-peer-selection-reminders')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sendPeerSelectionReminders(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return await this.reviewCyclesService.sendPeerSelectionReminders(
      reviewCycleToken,
      currentUser.organizationToken,
    );
  }

  @Put(':reviewCycleToken/peerFeedbackRequests')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sendPeerReviewFeedbackRequests(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    await this.reviewCyclesService.sendPeerReviewFeedbackRequests(
      reviewCycleToken,
      currentUser.organizationToken,
      Trigger.MANUAL,
    );
  }

  @Put(':reviewCycleToken/upwardFeedbackRequests')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sendUpwardReviewFeedbackRequests(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    await this.reviewCyclesService.sendUpwardReviewFeedbackRequests(
      reviewCycleToken,
      currentUser.organizationToken,
      Trigger.MANUAL,
    );
  }

  @Put(':reviewCycleToken/participants/:participant/send-feedback-requests')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sendUserPeerReviewFeedbackRequests(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Param('participant') participant: UserToken,
  ) {
    await this.reviewCyclesService.sendUserPeerReviewFeedbackRequests(
      reviewCycleToken,
      participant,
      currentUser.organizationToken,
    );
  }

  @Put(':reviewCycleToken/peer-feedback-request-reminders')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  sendPeerFeedbackRequestReminders(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Query('timing') timing: string,
  ) {
    if (timing !== 'in-progress' && timing !== 'due' && timing !== 'overdue') {
      throw new BadRequestException();
    }
    return this.reviewCyclesService.sendPeerFeedbackRequestReminders(
      reviewCycleToken,
      currentUser.organizationToken,
      timing,
    );
  }

  @Put(':reviewCycleToken/upward-feedback-request-reminders')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  sendUpwardFeedbackRequestReminders(
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Body('timing') timing: 'in-progress' | 'due' | 'overdue',
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    if (timing !== 'in-progress' && timing !== 'due' && timing !== 'overdue') {
      throw new BadRequestException();
    }
    return this.reviewCyclesService.sendUpwardFeedbackRequestReminders(
      reviewCycleToken,
      currentUser.organizationToken,
      timing,
    );
  }

  @Get(':reviewCycleToken/peer-reviews')
  getPeerReviews(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return this.reviewCyclesService.getPeerReviews(
      reviewCycleToken,
      currentUser.organizationToken,
    );
  }

  @Put(':reviewCycleToken/manager-reflection-reminder')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  sendManagerReflectionReminder(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Query('timing') timing: string,
  ) {
    if (timing !== 'in-progress' && timing !== 'due' && timing !== 'overdue') {
      throw new BadRequestException();
    }
    return this.reviewCyclesService.sendManagerReflectionReminder(
      reviewCycleToken,
      currentUser.organizationToken,
      timing,
    );
  }

  @Put(':reviewCycleToken/manager-reflection-cycle')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  startManagerReflectionCycle(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return this.reviewCyclesService.startManagerReflectionCycle(
      reviewCycleToken,
      currentUser.organizationToken,
      Trigger.MANUAL,
    );
  }

  @Post(':reviewCycleToken/admin/dashboard/search')
  reviewCycleDashboard(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Body('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Body('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Body('filter') filter?: DashboardRowFilter,
  ) {
    return this.reviewCyclesService.searchAdminDashboard(
      reviewCycleToken,
      currentUser.organizationToken,
      skip,
      limit,
      filter,
    );
  }

  @Get(':reviewCycleToken/admin/status')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  reviewCycleAdminStatus(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ): Promise<IReviewCycleStatus> {
    return this.reviewCyclesService.reviewCycleAdminStatus(
      reviewCycleToken,
      currentUser,
    );
  }

  @Get(':reviewCycleToken/dashboard')
  @Roles(...CUSTOMER_USER_ROLES)
  reviewCycleManagerDashboard(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return this.reviewCyclesService.reviewCycleDashboard(
      reviewCycleToken,
      currentUser.token,
      currentUser.organizationToken,
    );
  }

  @Get(':reviewCycleToken/preview/:reviewCycleComponentType')
  @Roles(...CUSTOMER_USER_ROLES)
  async preview(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Param('reviewCycleComponentType')
    rawReviewCycleComponentType: ReviewCycleComponentType,
  ): Promise<GetReflectionResponse> {
    const reviewCycleComponentType =
      rawReviewCycleComponentType.toUpperCase() as ReviewCycleComponentType;
    return await this.reviewCyclesService.reviewCyclePreview(
      reviewCycleToken,
      reviewCycleComponentType,
      currentUser.token,
      currentUser.organizationToken,
    );
  }

  @Delete(':reviewCycleToken/notifications/:type')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async deleteReviewCycleNotification(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Param('type') type: ReviewCycleEventType,
  ) {
    await this.reviewCyclesService.deleteReviewCycleNotification(
      currentUser,
      reviewCycleToken,
      type,
    );
    return {};
  }

  @Put(':reviewCycleToken/notifications')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async editReviewCycleNotifications(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Body() request: UpdateReviewCycleNotificationsRequest,
  ) {
    return await this.reviewCyclesService.editReviewCycleNotification(
      currentUser,
      reviewCycleToken,
      request,
    );
  }

  @Delete(':reviewCycleToken/batch-events/:reviewCycleBatchEventToken')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async deleteReviewCycleBatchEvent(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Param('reviewCycleBatchEventToken', ParseTokenPipe(ReviewCycleBatchEvent))
    reviewCycleBatchEventToken: ReviewCycleBatchEventToken,
  ) {
    return await this.reviewCyclesService.deleteReviewCycleBatchEvent(
      currentUser,
      reviewCycleToken,
      reviewCycleBatchEventToken,
    );
  }

  @Put(':reviewCycleToken/batch-events/:reviewCycleBatchEventToken')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async updateReviewCycleBatchEvent(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Param('reviewCycleBatchEventToken', ParseTokenPipe(ReviewCycleBatchEvent))
    reviewCycleBatchEventToken: ReviewCycleBatchEventToken,
    @Body('events') events: ReviewCycleEventType[],
    @Body('schedule') schedule: IAutoScheduledEventUpdate,
  ) {
    if (events.length === 0) {
      throw new BadRequestException();
    }
    return await this.reviewCyclesService.updateReviewCycleBatchEvent(
      currentUser,
      reviewCycleToken,
      reviewCycleBatchEventToken,
      events,
      schedule,
    );
  }

  @Post(':reviewCycleToken/batch-events')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async createReviewCycleBatchEvent(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken', ParseTokenPipe(ReviewCycle))
    reviewCycleToken: ReviewCycleToken,
    @Body('events') events: ReviewCycleEventType[],
    @Body('schedule') schedule: IAutoScheduledEventUpdate,
  ) {
    return await this.reviewCyclesService.createReviewCycleBatchEvent(
      currentUser,
      reviewCycleToken,
      events,
      schedule,
    );
  }

  @Put(':reviewCycleToken/self-reflection-reminder')
  sendSelfReflectionReminder(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Query('timing') timing: string,
  ) {
    if (timing !== 'in-progress' && timing !== 'due' && timing !== 'overdue') {
      throw new BadRequestException();
    }
    return this.reviewCyclesService.sendSelfReflectionReminder(
      reviewCycleToken,
      currentUser.organizationToken,
      timing,
    );
  }

  @Put(':reviewCycleToken/self-reflection-cycle')
  startSelfReflectionCycle(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return this.reviewCyclesService.startSelfReflectionCycle(
      reviewCycleToken,
      currentUser.organizationToken,
      Trigger.MANUAL,
    );
  }

  @Post(':reviewCycleToken/participants')
  addParticipants(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Body('participant') participant: UserToken,
    @Body('includeTeam', ParseBoolPipe) includeTeam: boolean,
  ) {
    return this.reviewCyclesService.addParticipants(
      reviewCycleToken,
      currentUser.organizationToken,
      participant,
      includeTeam,
    );
  }

  @Delete(':reviewCycleToken/participants/all')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  removeAllParticipants(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    return this.reviewCyclesService.removeAllParticipants(
      reviewCycleToken,
      currentUser.organizationToken,
    );
  }

  @Get(':reviewCycleToken/participants/:userToken/summary')
  @Roles(...CUSTOMER_USER_ROLES)
  getParticipantSummary(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Param('userToken') userToken: UserToken,
  ) {
    return this.reviewCyclesService.getParticipantSummary(
      reviewCycleToken,
      userToken,
      currentUser.organizationToken,
    );
  }

  @Get('user/:userToken/dashboard')
  @Roles(...CUSTOMER_USER_ROLES)
  async getUserDashboard(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ): Promise<IReviewCycleUserDashboardSummary> {
    return await this.reviewCyclesService.getUserDashboard(
      currentUser,
      userToken,
    );
  }

  @Get(':reviewCycleToken/participants/:userToken/widget')
  @Roles(...CUSTOMER_USER_ROLES)
  async managerWidgetDetails(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ): Promise<{
    reviewCycle?: IReviewCycle;
    dashboardRow?: IReviewCycleDashboardRow;
    isReport?: boolean;
  }> {
    await this.accessService.assertUserReadAccess(userToken, currentUser.token);
    return await this.reviewCyclesService.getManagerWidgetDetails(
      userToken,
      currentUser,
    );
  }

  @Delete(':reviewCycleToken/participants/:userToken')
  removeParticipant(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Param('userToken') userToken: UserToken,
  ) {
    return this.reviewCyclesService.removeParticipant(
      reviewCycleToken,
      currentUser.organizationToken,
      userToken,
    );
  }

  @Put(':reviewCycleToken/participants/:participantToken/release-feedback')
  @Roles(...CUSTOMER_USER_ROLES)
  async releaseFeedback(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Param('participantToken') participantToken: UserToken,
  ) {
    const result = await this.reviewCyclesService.releaseCycleContent(
      reviewCycleToken,
      currentUser,
      participantToken,
    );
    if (result === 'not-found' || result === 'no-permission') {
      throw new NotFoundException();
    }
    return result;
  }

  @Put(':reviewCycleToken/send-release-reviews-reminders')
  @Roles(...CUSTOMER_USER_ROLES)
  async sendReleaseReviewsReminder(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
  ) {
    await this.reviewCyclesService.sendReleaseReviewsReminder(
      reviewCycleToken,
      currentUser.organizationToken,
    );
  }

  @Put(':reviewCycleToken/participants/:userToken/mockSelfReview')
  @UseGuards(InternalGuard)
  async mockSelfReview(
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Param('userToken') userToken: UserToken,
  ) {
    const selfReflection = await this.reflectionsService.findOne({
      where: {
        reviewCycleToken,
        receiverToken: userToken,
        authorToken: userToken,
      },
      relations: {
        author: true,
      },
    });
    if (!selfReflection) {
      throw new BadRequestException(
        `No self reflection for ${[reviewCycleToken, userToken].join(', ')}`,
      );
    }
    return await this.mockCompleteReview(selfReflection);
  }

  @Put(':reviewCycleToken/participants/:userToken/mockManagerReview')
  @UseGuards(InternalGuard)
  async mockManagerReview(
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Param('userToken') userToken: UserToken,
  ) {
    const managerReflection = await this.reviewsService.getManagerReview(
      reviewCycleToken,
      userToken,
    );
    if (!managerReflection) {
      throw new BadRequestException();
    }
    return await this.mockCompleteReview(managerReflection);
  }

  private async mockCompleteReview(reflection: IReflection) {
    const questionSet = await this.questionSetsService.getByToken(
      reflection.questionSetToken,
    );
    const responses: ReflectionResponseInput[] = questionSet.questions
      .map((question): ReflectionResponseInput => {
        if (isOpenEndedQuestion(question)) {
          return {
            questionToken: question.token,
            type: 'text',
            question,
            content: sample(mockResponses),
          };
        } else if (
          isRatingQuestion(question) ||
          isMultipleChoiceQuestion(question)
        ) {
          return {
            questionToken: question.token,
            type:
              question.type === QuestionType.MULTIPLE_CHOICE
                ? 'multiple_choice'
                : 'rating',
            question,
            rating: sample(question.scale).value,
          };
        } else if (isRankQuestion(question)) {
          const ranking: Record<IRankOption['token'], number> = {};
          const rankNumbers = shuffle(
            times(question.rankingOptions.length, (index) => index + 1),
          );
          question.rankingOptions.forEach((option, index) => {
            ranking[option.token] = rankNumbers[index];
          });
          return {
            questionToken: question.token,
            type: 'rank',
            question,
            ranking,
          };
        }
        return null;
      })
      .filter((r) => !!r);
    const request: UpdateReflectionRequest = {
      draft: false,
      responses,
      textContext: '',
      privateNote: '',
      tags: [],
    };
    await this.reflectionsService.update(
      reflection.author,
      reflection.token,
      request,
      EventSource.WEB,
    );
  }

  @Get(':reviewCycleToken/new-upward-feedback')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async createUpwardFeedbackReviewAndSendRequests(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('reviewCycleToken') reviewCycleToken: ReviewCycleToken,
    @Query('userToken') userToken: UserToken,
  ) {
    return await this.reviewCyclesService.createUpwardFeedbackReviewAndSendRequests(
      currentUser.organizationToken,
      reviewCycleToken,
      userToken,
    );
  }
}
