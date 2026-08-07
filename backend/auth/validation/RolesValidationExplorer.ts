import { getMetadata } from '@backend/common/getMetadata';
import { Injectable, OnModuleInit, RequestMethod, Type } from '@nestjs/common';
import { GUARDS_METADATA, METHOD_METADATA } from '@nestjs/common/constants';
import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { InstanceWrapper } from '@nestjs/core/injector/instance-wrapper';
import { UserRole } from '@shared/types';

import { ROLES_METADATA } from '../roles.decorator';

@Injectable()
export class RolesValidationExplorer implements OnModuleInit {
  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly metadataScanner: MetadataScanner,
    private readonly reflector: Reflector,
  ) {}

  onModuleInit() {
    this.explore();
  }

  explore() {
    const instanceWrappers: InstanceWrapper[] =
      this.discoveryService.getControllers();

    const errors = [];
    for (const wrapper of instanceWrappers) {
      const { instance, name, metatype } = wrapper;

      const hasControllerRoleGuard = hasRoleGuard(this.reflector, metatype);

      this.metadataScanner.scanFromPrototype(
        instance,
        Object.getPrototypeOf(instance),
        (methodName: string) => {
          const methodRef = instance[methodName];
          const isHttpMethod =
            getMetadata<RequestMethod | undefined>(
              this.reflector,
              METHOD_METADATA,
              methodRef,
            ) !== undefined;
          if (!isHttpMethod) {
            return;
          }

          const hasMethodRoleGuard = hasControllerRoleGuard
            ? true
            : hasRoleGuard(this.reflector, methodRef);

          const roles = getMetadata<UserRole[]>(
            this.reflector,
            ROLES_METADATA,
            methodRef,
          );
          const isMissingRoles = !roles || roles.length === 0;

          const fullMethodName = `${name}.${methodName}`;

          if (IGNORE_LIST.has(fullMethodName)) {
            return;
          }

          if (!hasMethodRoleGuard) {
            errors.push(
              `${fullMethodName} is missing @UseRoles(RolesGuard) or on the controller`,
            );
          }
          if (isMissingRoles) {
            errors.push(
              `${fullMethodName} is missing a valid @Roles decorator`,
            );
          }
        },
      );
    }

    if (errors.length > 0) {
      throw new Error(errors.join('\n'));
    }
  }
}

const hasRoleGuard = (
  reflector: Reflector,
  // eslint-disable-next-line @typescript-eslint/ban-types
  target: Function | Type<any>,
): boolean => {
  // eslint-disable-next-line @typescript-eslint/ban-types
  const guards = getMetadata<Function[] | undefined>(
    reflector,
    GUARDS_METADATA,
    target,
  );
  return guards && guards.some((f) => f.name === 'RolesGuard');
};

const IGNORE_LIST = new Set([
  'AppController.getMicrosoftIdentifyConfig',
  'FeaturesController.getOrganizationFeatures',
  'EventsController.record',
  'HealthController.check',
  'UsersController.getTeamMembers',
  'UsersController.getCurrentUserManagers',
  'UsersController.updateSelf',
  'UsersController.update',
  'UsersController.updatePassword',
  'UsersController.getSelf',
  'UsersController.get',
  'UsersController.search',
  'UsersController.selectUserSearch',
  'AuthController.login',
  'AuthController.loginWithCode',
  'AuthController.loginWithToken',
  'AuthController.requestLoginCode',
  'AuthController.googleOAuth',
  'AuthController.googleOAuthCallback',
  'AuthController.microsoftOAuth',
  'AuthController.microsoftOAuthCallback',
  'AuthController.unimpersonate',
  'AuthController.logout',
  'AuthController.session',
  'AuthController.invalidSession',
  'AuthController.badRequest',
  'NotificationsController.searchNotifications',
  'NotificationsController.getUserNotifications',
  'NotificationsController.addTemplate',
  'NotificationsController.listTemplates',
  'NotificationsController.getTemplate',
  'NotificationsController.updateTemplate',
  'NotificationsController.deleteTemplate',
  'NotificationsController.sendAdminInvite',
  'NotificationsController.sendSandboxInvite',
  'NotificationsController.previewAdminInvite',
  'FeedbackController.requestFeedbackFromTemplate',
  'FeedbackController.requestFeedback',
  'FeedbackController.giveFeedbackResponse',
  'FeedbackController.giveFeedback',
  'FeedbackController.getRecentFeedbackForManager',
  'FeedbackController.updateBasicFeedback',
  'FeedbackController.updateFeedback',
  'FeedbackController.getRecentFeedback',
  'FeedbackController.getFeedback',
  'FeedbackRequestController.getRequest',
  'FeedbackRequestController.getParameters',
  'FeedbackRequestController.getDraftResponses',
  'FeedbackRequestController.saveDraftResponse',
  'ReactionsController.getImpactReactions',
  'ReactionsController.setImpactReactions',
  'TasksController.get',
  'TasksController.getOutstandingTaskCount',
  'TasksController.getTask',
  'TasksController.completeTask',
  'TasksController.declineTask',
  'SetupController.activateOrganization',
  'SetupController.sendUserInvites',
  'SetupController.getSetupStatus',
  'TeamSummaryController.getTeamSummary',
  'ImpactsController.findImpacts',
  'ImpactsController.getImpactEntryMap',
  'ImpactsController.addImpact',
  'ImpactsController.getSuggestionFromCompletion',
  'ImpactsController.getEntryFromCompletion',
  'ImpactsController.suggestEntry',
  'ImpactsController.getSuggestedEntry',
  'ImpactsController.getOwnTasks',
  'ImpactsController.updateImpact',
  'ImpactsController.getImpact',
  'ImpactsController.getFullImpact',
  'ImpactsController.deleteImpact',
  'ImpactsController.upsertImpactFeedback',
  'ImpactsController.getImpactFeedbackForUser',
  'ImpactsController.manualSendManagerInactivityNotifications',
  'ImpactsController.sendInactivityToManager',
  'ImpactsController.sendImpactFeedbackReminder',
  'ImpactsController.sendManagerWeeklySummary',
  'ImpactsController.sendManagerWeeklySummaryBroadcast',
  'JournalInternalController.search',
  'JournalInternalController.updateDescriptionMarkdown',
  'JournalInternalController.backfillDescriptionMarkdowns',
  'CommentsController.updateComment',
  'CommentsController.removeComment',
  'CommentsController.addComment',
  'OnaController.getSuggestedCollaborators',
  'GithubController.handleWebhook',
  'GithubController.newInstallation',
  'ChartsController.getFeatureUtilizationChart',
  'ChartsController.getTeamFeatureUtilizationChart',
  'ChartsController.getReportFeatureUtilizationChart',
  'SandboxController.createSandbox',
  'ReflectionsController.new',
  'ReflectionsController.find',
  'ReflectionsController.update',
  'ReflectionsController.list',
  'TagController.listGroups',
  'TagController.createGroup',
  'TagController.deleteGroup',
  'TagController.updateGroup',
  'TagController.getGroup',
  'TagController.update',
  'TagController.create',
  'TagController.deleteTag',
  'ReflectionConfigurationController.get',
  'ReflectionConfigurationController.setReflectionsEnabled',
  'ReflectionConfigurationController.addEnrolledManager',
  'ReflectionConfigurationController.removeEnrolledManager',
  'ReflectionConfigurationController.createNextReflection',
  'ReflectionConfigurationController.updateScheduledEvent',
  'ReflectionConfigurationController.deleteEvent',
  'ReflectionConfigurationController.reconcileReflectionSchedule',
  'ReflectionConfigurationController.sendDraft',
  'ReflectionConfigurationController.sendTasks',
  'ReflectionConfigurationController.sendReflectionNow',
  'ReflectionConfigurationController.sendTaskReminders',
  'SlackInteractionsController.processSlashCommand',
  'SlackInteractionsController.processInteractions',
  'SlackEventsController.processEvent',
  'PeerReviewsController.createNewReview',
  'PeerReviewsController.get',
  'PeerReviewsController.selectPeers',
  'PeerReviewsController.approvePeers',
  'PeerReviewsController.modifyPeers',
  'PeerReviewsInternalController.mockPeersSelected',
  'PeerReviewsInternalController.mockPeersApproved',
  'PeerReviewsInternalController.mockPeerFeedback',
  'UpwardReviewsInternalController.mockUpwardReviewReportsApproved',
  'UpwardReviewsInternalController.mockUpwardReviewFeedback',
  'ReviewCyclesController.listAll',
  'ReviewCyclesController.getManagerReview',
  'ReviewCyclesController.update',
  'ReviewCyclesController.startReviewCycle',
  'ReviewCyclesController.sendCycleIntroduction',
  'ReviewCyclesController.startPeerReviewCycle',
  'ReviewCyclesController.sendPeerApprovalReminders',
  'ReviewCyclesController.sendPeerSelectionReminders',
  'ReviewCyclesController.sendPeerReviewFeedbackRequests',
  'ReviewCyclesController.sendUserPeerReviewFeedbackRequests',
  'ReviewCyclesController.sendPeerFeedbackRequestReminders',
  'ReviewCyclesController.getPeerReviews',
  'ReviewCyclesController.sendManagerReflectionReminder',
  'ReviewCyclesController.startManagerReflectionCycle',
  'ReviewCyclesController.reviewCycleDashboard',
  'ReviewCyclesController.sendSelfReflectionReminder',
  'ReviewCyclesController.startSelfReflectionCycle',
  'ReviewCyclesController.addParticipants',
  'ReviewCyclesController.removeParticipant',
  'ReviewCyclesController.mockSelfReview',
  'ReviewCyclesController.mockManagerReview',
  'WorkdayInternalController.listFakePayloads',
  'WorkdayInternalController.getFakePayload',
  'WorkdayInternalController.createFakePayload',
  'WorkdayInternalController.updateFakePayload',
  'WorkdayInternalController.deleteFakePayload',
  'InternalController.sendCreateReminder',
  'InternalController.sendSuggestEntry',
  'SurveyCyclesController.addQuestion',
  'SurveyCyclesController.updateQuestion',
  'SurveyCyclesController.deleteQuestion',
  'GoalsController.listGoals',
  'GoalsController.createGoal',
  'GoalsController.updateGoal',
  'GoalsController.closeGoal',
  'GoalsController.findOne',
]);
