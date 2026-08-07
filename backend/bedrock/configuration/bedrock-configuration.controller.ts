import { CustomerUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import { DebugBedrockConfigurationScheduler } from '@backend/job_queues/DebugBedrockConfigurationScheduler';
import {
  GenerateBedrockReportJobData,
  GenerateBedrockReportScheduler,
} from '@backend/job_queues/GenerateBedrockReportScheduler';
import { Organization } from '@backend/organizations/organization.entity';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  BedrockBatchToken,
  BedrockConfigDebugRunToken,
  BedrockEnrollmentUpdate,
  BedrockMechanism,
  BedrockReportSendMode,
  BedrockReportType,
  BedrockRunOpts,
  BedrockRunToken,
  BedrockSummarySendMode,
  ChannelList,
  CreateBedrockBatchRequest,
  GetBedrockBatchesResponse,
  GetBedrockConfigurationResponse,
  GetBedrockRunsResponse,
  IBedrockChannelInfo,
  IBedrockConfigDebugRun,
  IBedrockEnrollment,
  IBedrockRun,
  IChannelInfo,
  RunBedrockRequest,
} from '@shared/bedrock';
import { IJiraDebugInfo } from '@shared/jira';
import {
  CUSTOMER_ADMIN_ROLES,
  CUSTOMER_USER_ROLES,
  FLINT_INTERNAL_USER_ROLES,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import {
  addWeeks,
  endOfDay,
  endOfWeek,
  startOfDay,
  startOfWeek,
} from 'date-fns';

import { IConversationReport } from './WorkIdentifier';
import { BedrockConfigDebugRun } from './bedrock-config-debug-run.entity';
import { BedrockConfigurationService } from './bedrock-configuration.service';
import { BedrockRun } from './bedrock-run.entity';

@Controller('bedrock-configuration')
@UseGuards(RolesGuard)
export class BedrockConfigurationController {
  constructor(
    private readonly scheduler: GenerateBedrockReportScheduler,
    private readonly debugReportScheduler: DebugBedrockConfigurationScheduler,
    private readonly bedrockConfigurationService: BedrockConfigurationService,
  ) {}

  @Get('organization/:organizationToken/jira/debug')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async jiraDebugInfo(
    @Param('organizationToken', ParseTokenPipe(Organization))
    organizationToken: OrganizationToken,
    @Query('startDate')
    startDate: string,
    @Query('endDate')
    endDate: string,
  ): Promise<IJiraDebugInfo> {
    return await this.bedrockConfigurationService.fetchJiraDebugInfo(
      organizationToken,
      new Date(startDate),
      new Date(endDate),
    );
  }

  @Get('organization/:organizationToken/identify-work/')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async identifyWork(
    @Param('organizationToken', ParseTokenPipe(Organization))
    organizationToken: OrganizationToken,
    @Query('startDate')
    startDate: string,
    @Query('endDate')
    endDate: string,
    @Query('maxGleaningSteps', ParseIntPipe)
    maxGleaningSteps: number,
  ): Promise<Record<string, IConversationReport>> {
    return await this.bedrockConfigurationService.identifyWork(
      organizationToken,
      startOfDay(new Date(startDate)),
      endOfDay(new Date(endDate)),
      maxGleaningSteps,
    );
  }

  @Get('organization/:organizationToken/debug-report/:token')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async debugReport(
    @Param('organizationToken', ParseTokenPipe(Organization))
    organizationToken: OrganizationToken,
    @Param('token', ParseTokenPipe(BedrockConfigDebugRun))
    token: BedrockConfigDebugRunToken,
  ): Promise<IBedrockConfigDebugRun> {
    const run = await this.bedrockConfigurationService.fetchDebugReport(
      organizationToken,
      token,
    );
    if (!run) {
      throw new NotFoundException();
    }
    return run;
  }

  @Get('organization/:organizationToken/debug-report')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async debugReports(
    @Param('organizationToken', ParseTokenPipe(Organization))
    organizationToken: OrganizationToken,
  ): Promise<IBedrockConfigDebugRun[]> {
    return await this.bedrockConfigurationService.fetchDebugReports(
      organizationToken,
    );
  }

  @Post('organization/:organizationToken/debug-report')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async scheduleDebugReport(
    @Param('organizationToken', ParseTokenPipe(Organization))
    organizationToken: OrganizationToken,
    @Body('startDate') startDate: Date,
    @Body('endDate') endDate: Date,
  ) {
    if (!organizationToken || !startDate || !endDate) {
      throw new BadRequestException();
    }

    await this.debugReportScheduler.addJob({
      organizationToken,
      startDate,
      endDate,
    });
  }

  @Get('scribe-page-enabled')
  @Roles(...CUSTOMER_USER_ROLES)
  async scribePageEnabled(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<boolean> {
    return await this.bedrockConfigurationService.scribePageEnabled(
      currentUser,
    );
  }

  @Post('organization/:organizationToken/run')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async runBedrock(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Body() request: RunBedrockRequest,
  ) {
    if (request.mechanism !== 'dm' && request.mechanism !== 'journal') {
      throw new BadRequestException();
    }

    if (!request.type) {
      throw new BadRequestException();
    }

    request.startDate = new Date(request.startDate);
    request.endDate = new Date(request.endDate);

    await this.bedrockConfigurationService.runBedrock(
      organizationToken,
      request,
    );
  }

  @Post(
    'organization/:organizationToken/batches/:batchToken/individual-summary',
  )
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async sendBedrockIndividualSummary(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('batchToken') batchToken: BedrockBatchToken,
    @Body('sendMode') sendMode: BedrockSummarySendMode,
    @Body('runToken', ParseTokenPipe(BedrockRun, { optional: true }))
    runToken?: BedrockRunToken,
  ) {
    await this.bedrockConfigurationService.sendIndividualSummary(
      organizationToken,
      batchToken,
      sendMode,
      runToken,
    );
  }

  @Post('organization/:organizationToken/batches/:batchToken/manager-summary')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async sendBedrockManagerSummary(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('batchToken') batchToken: BedrockBatchToken,
    @Body('sendMode') sendMode: BedrockSummarySendMode,
    @Body('runToken', ParseTokenPipe(BedrockRun, { optional: true }))
    runToken?: BedrockRunToken,
  ) {
    await this.bedrockConfigurationService.sendManagerSummary(
      organizationToken,
      batchToken,
      sendMode,
      runToken,
    );
  }

  @Post('organization/:organizationToken/batches')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async createBedrockBatch(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Body() request: CreateBedrockBatchRequest,
  ) {
    if (!request.type) {
      throw new BadRequestException();
    }

    request.startDate = new Date(request.startDate);
    request.endDate = new Date(request.endDate);
    await this.bedrockConfigurationService.createBatch(
      organizationToken,
      request,
    );
  }

  @Get('organization/:organizationToken/batches')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async bedrockBatches(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ): Promise<GetBedrockBatchesResponse> {
    return await this.bedrockConfigurationService.getBedrockBatches(
      organizationToken,
    );
  }

  @Post('organization/:organizationToken/batches/:batchToken/prepare')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async prepareBedrockBatch(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('batchToken') bedrockBatchToken: BedrockBatchToken,
    @Body('mechanism') mechanism: BedrockMechanism,
    @Body('runOpts') runOpts: BedrockRunOpts,
  ) {
    return await this.bedrockConfigurationService.prepareBedrockBatch(
      organizationToken,
      bedrockBatchToken,
      runOpts,
      mechanism,
    );
  }

  @Post('organization/:organizationToken/batches/:batchToken/prompt')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async clearBedrockPrompt(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('batchToken') bedrockBatchToken: BedrockBatchToken,
    @Body('runToken', ParseTokenPipe(BedrockRun, { optional: true }))
    runToken?: BedrockRunToken,
  ) {
    return await this.bedrockConfigurationService.clearPrompt(
      organizationToken,
      bedrockBatchToken,
      runToken,
    );
  }

  @Post('organization/:organizationToken/batches/:batchToken/send')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async sendBedrockBatch(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('batchToken') bedrockBatchToken: BedrockBatchToken,
    @Body('mechanism') mechanism: BedrockMechanism,
    @Body('sendMode') sendMode: BedrockReportSendMode,
  ) {
    return await this.bedrockConfigurationService.sendBedrockBatch(
      organizationToken,
      bedrockBatchToken,
      mechanism,
      sendMode,
    );
  }

  @Get('organization/:organizationToken/batches/:batchToken')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async bedrockRuns(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('batchToken') bedrockBatchToken: BedrockBatchToken,
  ): Promise<GetBedrockRunsResponse> {
    const batch = await this.bedrockConfigurationService.getBedrockBatch(
      organizationToken,
      bedrockBatchToken,
    );
    if (!batch) {
      throw new NotFoundException();
    }

    const runs = await this.bedrockConfigurationService.getRunsByBatch(
      organizationToken,
      bedrockBatchToken,
    );
    return { batch, runs };
  }

  @Get('organization/:organizationToken/batches/:batchToken/runs/:runToken')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async bedrockRun(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('batchToken') batchToken: BedrockBatchToken,
    @Param('runToken') runToken: BedrockRunToken,
  ): Promise<IBedrockRun> {
    return await this.bedrockConfigurationService.getBedrockRun(
      organizationToken,
      batchToken,
      runToken,
    );
  }

  @Post(
    'organization/:organizationToken/batches/:batchToken/runs/:runToken/prepare',
  )
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async prepareBedrockRun(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('batchToken') batchToken: BedrockBatchToken,
    @Param('runToken') runToken: BedrockRunToken,
    @Body('mechanism') mechanism: BedrockMechanism,
    @Body('runOpts') runOpts: BedrockRunOpts,
  ) {
    await this.bedrockConfigurationService.prepareBedrockRun(
      organizationToken,
      batchToken,
      runToken,
      runOpts,
      mechanism,
    );
  }

  @Post(
    'organization/:organizationToken/batches/:batchToken/runs/:runToken/send',
  )
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async sendBedrockRun(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('batchToken') batchToken: BedrockBatchToken,
    @Param('runToken') runToken: BedrockRunToken,
    @Body('mechanism') mechanism: BedrockMechanism,
    @Body('sendMode') sendMode: BedrockReportSendMode,
  ) {
    await this.bedrockConfigurationService.sendBedrockRun(
      organizationToken,
      batchToken,
      runToken,
      mechanism,
      sendMode,
    );
  }

  @Post('generate/:organizationToken/:userToken/:mechanism')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async generate(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('userToken') userToken: UserToken,
    @Param('mechanism') mechanism: 'journal' | 'dm',
  ) {
    if (mechanism !== 'dm' && mechanism !== 'journal') {
      throw new BadRequestException();
    }
    const startOfLastWeek = startOfWeek(addWeeks(new Date(), -1));
    const endOfLastWeek = endOfWeek(startOfLastWeek);
    const job: GenerateBedrockReportJobData = {
      organizationToken,
      targetUserTokens: [userToken],
      oldest: `${startOfLastWeek.getTime() / 1000}`,
      latest: `${endOfLastWeek.getTime() / 1000}`,
      mechanisms: [mechanism],
      maxEntryCount: 10,
      suggestedEntryCount: 3,
      adjacentMessageCount: 2,
      type: BedrockReportType.BASIC,
    };
    await this.scheduler.addJob(job);
  }

  @Get('organization/:organizationToken/enrolled')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async enrolledBedrockUsersInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ): Promise<IBedrockEnrollment[]> {
    return await this.bedrockConfigurationService.getEnrolledUsers(
      organizationToken,
    );
  }

  @Get('enrolled')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async enrolledBedrockUsers(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IBedrockEnrollment[]> {
    return await this.bedrockConfigurationService.getEnrolledUsers(
      currentUser.organizationToken,
    );
  }

  @Get('organization/:organizationToken/configuration')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async bedrockConfigurationInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ): Promise<GetBedrockConfigurationResponse> {
    return await this.bedrockConfigurationService.getConfigurationResponse(
      organizationToken,
    );
  }

  @Get('organization/:organizationToken/enrolled-channels')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async bedrockEnrolledChannelsInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ): Promise<IChannelInfo[]> {
    return await this.bedrockConfigurationService.getEnrolledChannels(
      organizationToken,
    );
  }

  @Get('enrolled-channels')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async bedrockEnrolledChannelsAdmin(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IChannelInfo[]> {
    return await this.bedrockConfigurationService.getEnrolledChannels(
      currentUser.organizationToken,
    );
  }

  @Get('configuration')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async bedrockConfigurationAdmin(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<GetBedrockConfigurationResponse> {
    return await this.bedrockConfigurationService.getConfigurationResponse(
      currentUser.organizationToken,
    );
  }

  @Post('organization/:organizationToken/channels/refresh')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async refreshBedrockEligibleChannnelsInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ) {
    return await this.bedrockConfigurationService.refreshEligibleChannels(
      organizationToken,
      true,
    );
  }

  @Post('channels/refresh')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async refreshBedrockEligibleChannnelsAdmin(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ) {
    return await this.bedrockConfigurationService.refreshEligibleChannels(
      currentUser.organizationToken,
      false,
    );
  }

  @Get('organization/:organizationToken/channel-info')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async bedrockChannelInfoInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ): Promise<IBedrockChannelInfo> {
    return await this.bedrockConfigurationService.channelInfo(
      organizationToken,
    );
  }

  @Get('channel-info')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async bedrockChannelInfoAdmin(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IBedrockChannelInfo> {
    return await this.bedrockConfigurationService.channelInfo(
      currentUser.organizationToken,
    );
  }

  @Get('organization/:organizationToken/channels')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async bedrockEligibleChannelsInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ): Promise<ChannelList> {
    return await this.bedrockConfigurationService.eligibleChannels(
      organizationToken,
    );
  }

  @Get('channels')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async bedrockEligibleChannelsAdmin(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<ChannelList> {
    return await this.bedrockConfigurationService.eligibleChannels(
      currentUser.organizationToken,
    );
  }

  @Post('organization/:organizationToken/channels')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async addBedrockChannelsInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Body('channelIds') channelIds: string[],
  ): Promise<void> {
    return await this.bedrockConfigurationService.addChannels(
      organizationToken,
      channelIds,
    );
  }

  @Post('channels')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async addBedrockChannelsAdmin(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Body('channelIds') channelIds: string[],
  ): Promise<void> {
    return await this.bedrockConfigurationService.addChannels(
      currentUser.organizationToken,
      channelIds,
    );
  }

  @Delete('organization/:organizationToken/channels/:channelId')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async deleteBedrockChannelInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('channelId') channelId: string,
  ): Promise<void> {
    return await this.bedrockConfigurationService.deleteChannel(
      organizationToken,
      channelId,
    );
  }

  @Delete('channels/:channelId')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async deleteBedrockChannelAdmin(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('channelId') channelId: string,
  ): Promise<void> {
    return await this.bedrockConfigurationService.deleteChannel(
      currentUser.organizationToken,
      channelId,
    );
  }

  @Put('organization/:organizationToken/enroll')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async updateBedrockEnrollmentInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Body('userToken') userToken: UserToken,
    @Body('updates') updates: BedrockEnrollmentUpdate,
  ): Promise<void> {
    await this.bedrockConfigurationService.updateEnrollment(
      organizationToken,
      userToken,
      updates,
    );
  }

  @Put('enroll')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async updateBedrockEnrollmentAdmin(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Body('userToken') userToken: UserToken,
    @Body('updates') updates: BedrockEnrollmentUpdate,
  ): Promise<void> {
    await this.bedrockConfigurationService.updateEnrollment(
      currentUser.organizationToken,
      userToken,
      updates,
    );
  }

  @Post('organization/:organizationToken/enroll')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async enrollBedrockUsersInternal(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Body('userToken') userToken: UserToken,
  ) {
    return await this.bedrockConfigurationService.enrollUser(
      userToken,
      organizationToken,
    );
  }

  @Post('enroll')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async enrollBedrockUser(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Body('userToken') userToken: UserToken,
  ) {
    return await this.bedrockConfigurationService.enrollUser(
      userToken,
      currentUser.organizationToken,
    );
  }

  @Delete('enrolled/:userToken')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async deleteEnrolledBedrockUser(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ) {
    return await this.bedrockConfigurationService.deleteEnrolledUser(
      userToken,
      currentUser.organizationToken,
    );
  }

  @Delete('organization/:organizationToken/enrolled/:userToken')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async deleteEnrolledBedrockUserInternal(
    @Param('userToken') userToken: UserToken,
    @Param('organizationToken') organizationToken: OrganizationToken,
  ) {
    return await this.bedrockConfigurationService.deleteEnrolledUser(
      userToken,
      organizationToken,
    );
  }
}
