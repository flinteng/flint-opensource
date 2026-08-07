import { OrganizationToken, UserToken } from './types';

export enum Feature {
  GITHUB_INTEGRATION = 'GITHUB_INTEGRATION',
  REFLECTIONS = 'REFLECTIONS',
  HIGHLIGHT_DISABLED = 'HIGHLIGHT_DISABLED',
  REFLECTION_TAGS_ENABLED = 'REFLECTION_TAGS_ENABLED',
  REVIEW_CYCLES = 'REVIEW_CYCLES',
  SKIP_INITIAL_SLACK_SYNC = 'SKIP_INITIAL_SLACK_SYNC',
  SURVEYS = 'SURVEYS',
  USE_HRBPS = 'USE_HRBPS',
  EMAIL_NOTIFICATIONS = 'EMAIL_NOTIFICATIONS',
  JOURNAL = 'JOURNAL',
  SLACK = 'SLACK',
  MESSAGES_ENABLED = 'MESSAGES_ENABLED',
  GOALS = 'GOALS',
  PUBLIC_GOALS = 'PUBLIC_GOALS',
  REVIEW_PREVIEW = 'REVIEW_PREVIEW',
  SHOW_RECENT_JOURNAL_ENTRIES_IN_REVIEW = 'SHOW_RECENT_JOURNAL_ENTRIES_IN_REVIEW',
  ENABLE_1ON1s = 'ENABLE_1ON1s',
  SUPRESS_CYCLE_PEER_REQUEST_NOTIFICATIONS = 'SUPRESS_CYCLE_PEER_REQUEST_NOTIFICATIONS',
  ADMIN_ONLY_PEER_SELECTION = 'ADMIN_ONLY_PEER_SELECTION',
  ENABLE_ALIGNMENT_INDICATORS = 'ENABLE_ALIGNMENT_INDICATORS',
  ALIGNMENT_INDICATOR_FAST_MODE = 'ALIGNMENT_INDICATOR_FAST_MODE',
  SKIP_MANAGER_CYCLE_NOTIFICATIONS = 'SKIP_MANAGER_CYCLE_NOTIFICATIONS',
  ALLOW_MULTIPLE_MANAGERS = 'ALLOW_MULTIPLE_MANAGERS',
  JOURNAL_RELATED_GOALS = 'JOURNAL_RELATED_GOALS',
  SKIP_VALIDATE_SLACK_ACCESS = 'SKIP_VALIDATE_SLACK_ACCESS',
  ADMIN_USER_ADD = 'ADMIN_USER_ADD',
  FORCE_REFRESH = 'FORCE_REFRESH',
  TEAM_METRICS = 'TEAM_METRICS',
  ENABLE_REVIEW_CYCLE_CLOSING = 'ENABLE_REVIEW_CYCLE_CLOSING',
  PUBLIC_JOURNAL_ENABLED = 'PUBLIC_JOURNAL_ENABLED',
  ANALYTICS_DASHBOARD = 'ANALYTICS_DASHBOARD',
  ENABLE_CHECK_INS = 'ENABLE_CHECK_INS',
  PERFORMANCE_SUMMARIES = 'PERFORMANCE_SUMMARIES',
  ENABLE_BEDROCK = 'ENABLE_BEDROCK',
  ALLOW_BEDROCK_PRIVATE_CHANNELS = 'ALLOW_BEDROCK_PRIVATE_CHANNELS',
  DISABLE_BEDROCK_CHANNEL_CACHE = 'DISABLE_BEDROCK_CHANNEL_CACHE',
  UPWARD_FEEDBACK_ENABLED = 'UPWARD_FEEDBACK_ENABLED',
  ENABLE_BEDROCK_LINEAR_PARSING = 'ENABLE_BEDROCK_LINEAR_PARSING',
  SCRIBE_PAGE_ENABLED = 'SCRIBE_PAGE_ENABLED',
  ENABLE_BEDROCK_JIRA_PARSING = 'ENABLE_BEDROCK_JIRA_PARSING',
  ADMIN_ONLY_ANONYMOUS_SURVEYS = 'ADMIN_ONLY_ANONYMOUS_SURVEYS',
  BEDROCK_USE_DB_FOR_CHANNELS = 'BEDROCK_USE_DB_FOR_CHANNELS',
  ENABLE_DIRECT_JIRA_INTEGRATION = 'ENABLE_DIRECT_JIRA_INTEGRATION',
  DISABLE_CYCLE_RELEASE = 'DISABLE_CYCLE_RELEASE',
  ENABLE_BEDROCK_DIRECT_JIRA_INTEGRATION = 'ENABLE_BEDROCK_DIRECT_JIRA_INTEGRATION',
  ENABLE_NEW_CYCLE_SCHEDULING = 'ENABLE_NEW_CYCLE_SCHEDULING',
  ENABLE_BEDROCK_DIRECT_GITHUB_INTEGRATION = 'ENABLE_BEDROCK_DIRECT_GITHUB_INTEGRATION',
  ENABLE_ENGAGEMENT_RESULTS = 'ENABLE_ENGAGEMENT_RESULTS',
  ENABLE_ENGAGEMENT_RESULTS_BY_TEAM = 'ENABLE_ENGAGEMENT_RESULTS_BY_TEAM',
  ENGAGEMENT_RESULTS_MINIMUM_SUBMISSION_COUNT = 'ENGAGEMENT_RESULTS_MINIMUM_SUBMISSION_COUNT',
  ENGAGEMENT_RESULTS_MINIMUM_TEXT_RESPONSE_COUNT = 'ENGAGEMENT_RESULTS_MINIMUM_TEXT_RESPONSE_COUNT',
  WEB_ONLY_MANAGER_REVIEWS = 'WEB_ONLY_MANAGER_REVIEWS',
  WEB_ONLY_REVIEWS = 'WEB_ONLY_REVIEWS',
  DISABLE_REFLECTION_REPLIES = 'DISABLE_REFLECTION_REPLIES',
  ENABLE_UPWARD_FEEDBACK_WITHOUT_MANAGER = 'ENABLE_UPWARD_FEEDBACK_WITHOUT_MANAGER',
  ENABLE_CYCLES_IN_1ON1s = 'ENABLE_CYCLES_IN_1ON1s',
}

export interface IFeatureValue {
  booleanValue?: boolean;
  stringValue?: string;
  numberValue?: number;
}

export interface IFeatureOverride extends IFeatureValue {
  feature: Feature;
  entityToken: UserToken | OrganizationToken;
  createdDate: Date;
  updatedDate: Date;
}

export const featureDefaults: Record<Feature, IFeatureValue> = {
  [Feature.GITHUB_INTEGRATION]: {
    booleanValue: false,
  },
  [Feature.REFLECTIONS]: {
    booleanValue: false,
  },
  [Feature.HIGHLIGHT_DISABLED]: {
    booleanValue: false,
  },
  [Feature.REFLECTION_TAGS_ENABLED]: {
    booleanValue: false,
  },
  [Feature.REVIEW_CYCLES]: {
    booleanValue: false,
  },
  [Feature.SKIP_INITIAL_SLACK_SYNC]: {
    booleanValue: false,
  },
  [Feature.SURVEYS]: {
    booleanValue: false,
  },
  [Feature.USE_HRBPS]: {
    booleanValue: false,
  },
  [Feature.SLACK]: {
    booleanValue: true,
  },
  [Feature.EMAIL_NOTIFICATIONS]: {
    booleanValue: false,
  },
  [Feature.JOURNAL]: {
    booleanValue: true,
  },
  [Feature.MESSAGES_ENABLED]: {
    booleanValue: false,
  },
  [Feature.GOALS]: {
    booleanValue: false,
  },
  [Feature.PUBLIC_GOALS]: {
    booleanValue: false,
  },
  [Feature.REVIEW_PREVIEW]: {
    booleanValue: true,
  },
  [Feature.SHOW_RECENT_JOURNAL_ENTRIES_IN_REVIEW]: {
    booleanValue: false,
  },
  [Feature.ENABLE_1ON1s]: {
    booleanValue: false,
  },
  [Feature.SUPRESS_CYCLE_PEER_REQUEST_NOTIFICATIONS]: {
    booleanValue: false,
  },
  [Feature.ADMIN_ONLY_PEER_SELECTION]: {
    booleanValue: false,
  },
  [Feature.ENABLE_ALIGNMENT_INDICATORS]: {
    booleanValue: false,
  },
  [Feature.ALIGNMENT_INDICATOR_FAST_MODE]: {
    booleanValue: false,
  },
  [Feature.SKIP_MANAGER_CYCLE_NOTIFICATIONS]: {
    booleanValue: false,
  },
  [Feature.ALLOW_MULTIPLE_MANAGERS]: {
    booleanValue: false,
  },
  [Feature.JOURNAL_RELATED_GOALS]: {
    booleanValue: false,
  },
  [Feature.SKIP_VALIDATE_SLACK_ACCESS]: {
    booleanValue: false,
  },
  [Feature.ADMIN_USER_ADD]: {
    booleanValue: false,
  },
  [Feature.FORCE_REFRESH]: {
    booleanValue: false,
  },
  [Feature.TEAM_METRICS]: {
    booleanValue: false,
  },
  [Feature.ENABLE_REVIEW_CYCLE_CLOSING]: {
    booleanValue: false,
  },
  [Feature.PUBLIC_JOURNAL_ENABLED]: {
    booleanValue: false,
  },
  [Feature.ANALYTICS_DASHBOARD]: {
    booleanValue: false,
  },
  [Feature.ENABLE_CHECK_INS]: {
    booleanValue: false,
  },
  [Feature.PERFORMANCE_SUMMARIES]: {
    booleanValue: false,
  },
  [Feature.ENABLE_BEDROCK]: {
    booleanValue: false,
  },
  [Feature.ALLOW_BEDROCK_PRIVATE_CHANNELS]: {
    booleanValue: false,
  },
  [Feature.DISABLE_BEDROCK_CHANNEL_CACHE]: {
    booleanValue: false,
  },
  [Feature.UPWARD_FEEDBACK_ENABLED]: {
    booleanValue: true,
  },
  [Feature.ENABLE_BEDROCK_LINEAR_PARSING]: {
    booleanValue: false,
  },
  [Feature.SCRIBE_PAGE_ENABLED]: {
    booleanValue: false,
  },
  [Feature.ENABLE_BEDROCK_JIRA_PARSING]: {
    booleanValue: false,
  },
  [Feature.ADMIN_ONLY_ANONYMOUS_SURVEYS]: {
    booleanValue: true,
  },
  [Feature.BEDROCK_USE_DB_FOR_CHANNELS]: {
    booleanValue: false,
  },
  [Feature.ENABLE_DIRECT_JIRA_INTEGRATION]: {
    booleanValue: false,
  },
  [Feature.DISABLE_CYCLE_RELEASE]: {
    booleanValue: false,
  },
  [Feature.ENABLE_BEDROCK_DIRECT_JIRA_INTEGRATION]: {
    booleanValue: false,
  },
  [Feature.ENABLE_NEW_CYCLE_SCHEDULING]: {
    booleanValue: false,
  },
  [Feature.ENABLE_BEDROCK_DIRECT_GITHUB_INTEGRATION]: {
    booleanValue: false,
  },
  [Feature.ENABLE_ENGAGEMENT_RESULTS]: {
    booleanValue: false,
  },
  [Feature.ENABLE_ENGAGEMENT_RESULTS_BY_TEAM]: {
    booleanValue: false,
  },
  [Feature.ENGAGEMENT_RESULTS_MINIMUM_SUBMISSION_COUNT]: {
    numberValue: 5,
  },
  [Feature.ENGAGEMENT_RESULTS_MINIMUM_TEXT_RESPONSE_COUNT]: {
    numberValue: 5,
  },
  [Feature.WEB_ONLY_MANAGER_REVIEWS]: {
    booleanValue: false,
  },
  [Feature.WEB_ONLY_REVIEWS]: {
    booleanValue: false,
  },
  [Feature.DISABLE_REFLECTION_REPLIES]: {
    booleanValue: false,
  },
  [Feature.ENABLE_UPWARD_FEEDBACK_WITHOUT_MANAGER]: {
    booleanValue: true,
  },
  [Feature.ENABLE_CYCLES_IN_1ON1s]: {
    booleanValue: false,
  },
};

export interface IFeatureDetailsResponse {
  featureDefaults: Record<Feature, IFeatureValue>;
  featureOverrides: Record<Feature, IFeatureOverride>;
}

export interface IUpdateFeatureOverridesRequest {
  overrides: Array<Partial<IFeatureOverride>>;
}
