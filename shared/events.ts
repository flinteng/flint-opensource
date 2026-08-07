import { FlintInteractionMetadata } from '@backend/slack/slack_tracking.service';

import { ReflectionToken } from './reflections';
import { ReviewCycleToken } from './review-cycles';
import { SurveyCycleToken, SurveyParticipantToken } from './surveys';
import {
  FeedbackRequestToken,
  FeedbackToken,
  IUser,
  OrganizationToken,
  TaskToken,
  UserToken,
  isImpactToken,
} from './types';

export enum EventType {
  /** When a user successfully logs in */
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  /** When a user successfully logs in with a token */
  LOGIN_WITH_TOKEN_SUCCESS = 'LOGIN_WITH_TOKEN_SUCCESS',
  /** When a user fails to log in */
  LOGIN_FAILED = 'LOGIN_FAILED',
  /** When a user interacts with a slack notification. */
  NOTIFICATION_INTERACTION_SLACK = 'NOTIFICATION_INTERACTION_SLACK',
  /** When a user gives feedback. */
  FEEDBACK_GIVEN = 'FEEDBACK_GIVEN',
  /** When a user requests feedback. */
  FEEDBACK_REQUESTED = 'FEEDBACK_REQUESTED',
  /** When a user adds a comment. */
  COMMENT_ADDED = 'COMMENT_ADDED',
  /** When a user creates a journal entry. */
  IMPACT_ENTRY_CREATED = 'IMPACT_ENTRY_CREATED',
  /** When a user suggests a journal entry. */
  IMPACT_ENTRY_SUGGESTED = 'IMPACT_ENTRY_SUGGESTED',
  /** When a user completes (but not necessarily shares) their reflection. */
  REFLECTION_COMPLETE = 'REFLECTION_COMPLETE',
  SURVEY_SUBMITTED = 'SURVEY_SUBMITTED',
  FORCE_RELOAD = 'FORCE_RELOAD',
}

export enum EventSource {
  WEB = 'WEB',
  SLACK = 'SLACK',
}

export enum NumberValueType {
  GIVERS_SELECTED = 'GIVERS_SELECTED',
  CONTEXT_LENGTH = 'CONTEXT_LENGTH',
}

export enum StringValueType {
  /** The user token for which the suggested journal entry was sent */
  SUGGESTED_ENTRY_RECIPIENT = 'SUGGESTED_ENTRY_RECIPIENT',
  /** The entity token for which the given feedback pertains */
  FEEDBACK_ENTITY_TOKEN = 'FEEDBACK_ENTITY_TOKEN',
  /** The user token of whomever received the feedback */
  FEEDBACK_RECEIVER_TOKEN = 'FEEDBACK_RECEIVER_TOKEN',
  /** The user token of whomever gave or was requested to give the feedback */
  FEEDBACK_GIVER_TOKEN = 'FEEDBACK_GIVER_TOKEN',
  /** The reason for a login failure */
  LOGIN_FAILURE_REASON = 'LOGIN_FAILURE_REASON',
  /** The reason for a login failure */
  LOGIN_FLOW = 'LOGIN_FLOW',
  /** The user token of who received the reflection */
  REFLECTION_RECEIVER_TOKEN = 'REFLECTION_RECEIVER_TOKEN',

  /** An arbitrary token for a specific occurence of a slack flow. */
  FLOW_TOKEN = 'FLOW_TOKEN',

  /** A unique id for a notification from Slack. This is not a notification token. */
  NOTIFICATION_ID = 'NOTIFICATION_ID',
  /** The tracking id (notification id) of the message that produced the event's current message with its own unique tracking id. */
  LAST_TRACKING_ID = 'LAST_TRACKING_ID',

  NOTIFICATION_TEMPLATE_TOKEN = 'NOTIFICATION_TEMPLATE_TOKEN',
  NOTIFICATION_ACTION_ID = 'NOTIFICATION_ACTION_ID',
  NOTIFICATION_ORIGINAL_VALUE = 'NOTIFICATION_ORIGINAL_VALUE',
}

export interface IEvent {
  userAgent?: string;
  ipAddress?: string;
  organizationToken?: OrganizationToken;
  userToken?: UserToken;
  feedbackToken?: FeedbackToken;
  feedbackRequestToken?: FeedbackRequestToken;
  taskToken?: TaskToken;
  reviewCycleToken?: ReviewCycleToken;
  reflectionToken?: ReflectionToken;
  notificationToken?: string;
  commentToken?: string;
  impactToken?: string;
  suggestedEntryToken?: string;
  surveyCycleToken?: SurveyCycleToken;
  surveyParticipantToken?: SurveyParticipantToken;
  eventType: EventType;
  decimalValue?: number;
  decimalValueType?: string;
  numberValue?: number;
  numberValueType?: string;
  numberValue2?: number;
  numberValue2Type?: string;
  numberValue3?: number;
  numberValue3Type?: string;
  stringValue?: string;
  stringValueType?: string;
  stringValue2?: string;
  stringValue2Type?: string;
  stringValue3?: string;
  stringValue3Type?: string;
  source?: EventSource;
  createdAt?: Date;
  updatedAt?: Date;
}

export const createLoginEvent = (
  user: IUser,
  loginFlow: LoginFlow,
): IEvent => ({
  userToken: user.token,
  organizationToken: user.organizationToken,
  eventType: EventType.LOGIN_SUCCESS,
  stringValue: loginFlow,
  stringValueType: StringValueType.LOGIN_FLOW,
});

export const createLoginWithTokenEvent = (user: IUser): IEvent => ({
  userToken: user.token,
  organizationToken: user.organizationToken,
  eventType: EventType.LOGIN_WITH_TOKEN_SUCCESS,
});

export enum LoginFailedReason {
  INVALID_CODE = 'INVALID_CODE',
  INVALID_PASSWORD = 'INVALID_PASSWORD',
  INVALID_EMAIL = 'INVALID_EMAIL',
  INVALID_OAUTH_EMAIL = 'INVALID_OAUTH_EMAIL',
  ORGANIZATION_INACTIVE = 'ORGANIZATION_INACTIVE',
}

export enum LoginFlow {
  GOOGLE = 'GOOGLE',
  MICROSOFT = 'MICROSOFT',
  PASSWORD = 'PASSWORD',
  CODE = 'CODE',
}

export const createLoginFailedEvent = (
  failureReason: LoginFailedReason,
  organizationToken?: OrganizationToken,
): IEvent => ({
  eventType: EventType.LOGIN_FAILED,
  organizationToken,
  stringValue: failureReason,
  stringValueType: StringValueType.LOGIN_FAILURE_REASON,
});

export const createImpactCreatedEvent = (
  organizationToken: OrganizationToken,
  userToken: UserToken,
  impactToken: string,
): IEvent => ({
  eventType: EventType.IMPACT_ENTRY_CREATED,
  organizationToken,
  userToken,
  impactToken,
});

export const createImpactSuggestedEvent = (
  organizationToken: OrganizationToken,
  userToken: UserToken,
  suggestedEntryToken: string,
  recipientToken: UserToken,
): IEvent => ({
  eventType: EventType.IMPACT_ENTRY_SUGGESTED,
  organizationToken,
  userToken,
  suggestedEntryToken,
  stringValue: recipientToken,
  stringValueType: StringValueType.SUGGESTED_ENTRY_RECIPIENT,
});

export const createFeedbackGivenEvent = (
  organizationToken: OrganizationToken,
  giverToken: UserToken,
  feedbackToken: FeedbackToken,
  receiverToken: string,
  entityToken?: string,
  feedbackRequestToken?: FeedbackRequestToken,
  reviewCycleToken?: ReviewCycleToken,
  source?: EventSource,
): IEvent => ({
  eventType: EventType.FEEDBACK_GIVEN,
  organizationToken,
  feedbackToken,
  feedbackRequestToken,
  userToken: giverToken,
  impactToken: isImpactToken(entityToken) ? entityToken : undefined,
  stringValue: receiverToken,
  stringValueType: StringValueType.FEEDBACK_RECEIVER_TOKEN,
  stringValue2: entityToken,
  stringValue2Type: StringValueType.FEEDBACK_ENTITY_TOKEN,
  reviewCycleToken,
  source,
});

export const createFeedbackRequestedEvent = (
  organizationToken: OrganizationToken,
  requesterToken: UserToken,
  feedbackRequestToken: FeedbackRequestToken,
  giverToken: string,
): IEvent => ({
  eventType: EventType.FEEDBACK_REQUESTED,
  organizationToken,
  feedbackRequestToken,
  userToken: requesterToken,
  stringValue: giverToken,
  stringValueType: StringValueType.FEEDBACK_GIVER_TOKEN,
});

export const createCommentAddedEvent = (
  organizationToken: OrganizationToken,
  userToken: UserToken,
  commentToken: string,
  entityToken?: string,
): IEvent => ({
  eventType: EventType.COMMENT_ADDED,
  organizationToken,
  userToken,
  commentToken,
  stringValue: entityToken,
  stringValueType: StringValueType.FEEDBACK_ENTITY_TOKEN,
});

export const createNotificationInteractionEvent = (
  user: IUser,
  metadata: FlintInteractionMetadata,
): IEvent => ({
  eventType: EventType.NOTIFICATION_INTERACTION_SLACK,
  organizationToken: user.organizationToken,
  userToken: user.token,
  notificationToken: metadata.notificationToken,
  stringValueType: StringValueType.NOTIFICATION_TEMPLATE_TOKEN,
  stringValue: metadata.notificationTemplateToken,
  stringValue2Type: StringValueType.NOTIFICATION_ACTION_ID,
  stringValue2: metadata.actionId,
  stringValue3Type: StringValueType.NOTIFICATION_ORIGINAL_VALUE,
  stringValue3: metadata.originalValue,
});

export const createReflectionCompleteEvent = (
  source: EventSource,
  organizationToken: OrganizationToken,
  authorToken: UserToken,
  receiverToken: UserToken,
  reflectionToken: ReflectionToken,
  reviewCycleToken?: ReviewCycleToken,
): IEvent => ({
  eventType: EventType.REFLECTION_COMPLETE,
  organizationToken,
  userToken: authorToken,
  reflectionToken,
  reviewCycleToken,
  stringValue: receiverToken,
  stringValueType: StringValueType.REFLECTION_RECEIVER_TOKEN,
  source,
});

export const createSurveySubmittedEvent = (
  organizationToken: OrganizationToken,
  userToken: UserToken,
  surveyCycleToken: SurveyCycleToken,
  surveyParticipantToken: SurveyParticipantToken,
  source: EventSource,
): IEvent => ({
  eventType: EventType.SURVEY_SUBMITTED,
  organizationToken,
  userToken,
  surveyCycleToken,
  surveyParticipantToken,
  source,
});

export const createForceReloadEvent = (
  organizationToken: OrganizationToken,
  userToken: UserToken,
): IEvent => ({
  eventType: EventType.FORCE_RELOAD,
  organizationToken,
  userToken,
});
