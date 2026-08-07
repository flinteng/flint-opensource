import { IUser, OrganizationToken } from '@shared/types';

export interface ISessionUserSnapshot
  extends Pick<
    IUser,
    | 'token'
    | 'name'
    | 'source'
    | 'email'
    | 'googleEmail'
    | 'managerTokens'
    | 'organizationToken'
    | 'role'
    | 'firstLoginDate'
    | 'firstEntryCreatedDate'
    | 'slackId'
    | 'slackImageUrl'
    | 'githubLogin'
    | 'sendReportImpactCreatedNotifications'
    | 'sendReportImpactInactivityNotifications'
    | 'sendImpactFeedbackNotifications'
    | 'sendReportImpactFeedbackNotifications'
    | 'sendManagerWeeklyImpactTrackerSummary'
    | 'sendCreateImpactReminderNotifications'
    | 'showSlackJournalEntryTour'
    | 'showSlackSuggestedEntryTour'
  > {}

export interface ICustomerUserSnapshot extends IUser {
  organizationToken: OrganizationToken;
}
