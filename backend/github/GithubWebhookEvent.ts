export interface GithubPullRequest {
  url: string;
  id: number;
  node_id: string;
  html_url: string;
  diff_url: string;
  patch_url: string;
  issue_url: string;
  number: number;
  state: string;
  locked: boolean;
  title: string;
  user: {
    login: string;
    id: number;
    node_id: string;
    avatar_url: string;
    gravatar_id: string;
    url: string;
    html_url: string;
    followers_url: string;
    following_url: string;
    gists_url: string;
    starred_url: string;
    subscriptions_url: string;
    organizations_url: string;
    repos_url: string;
    events_url: string;
    received_events_url: string;
    type: string;
    site_admin: boolean;
  };
  body: string;
  created_at: string;
  updated_at: string;
  closed_at: string;
  merged_at: string | null;
  merge_commit_sha: string;
  assignee: {
    login: string;
    id: number;
    node_id: string;
    avatar_url: string;
    gravatar_id: string;
    url: string;
    html_url: string;
    followers_url: string;
    following_url: string;
    gists_url: string;
    starred_url: string;
    subscriptions_url: string;
    organizations_url: string;
    repos_url: string;
    events_url: string;
    received_events_url: string;
    type: string;
    site_admin: boolean;
  };
  assignees: any[]; // Add proper type definition if needed
  requested_reviewers: any[]; // Add proper type definition if needed
  requested_teams: any[]; // Add proper type definition if needed
  labels: any[]; // Add proper type definition if needed
  milestone: any; // Add proper type definition if needed
  draft: boolean;
  commits_url: string;
  review_comments_url: string;
  review_comment_url: string;
  comments_url: string;
  statuses_url: string;
  head: {
    label: string;
    ref: string;
    sha: string;
    user: any; // Add proper type definition if needed
    repo: any; // Add proper type definition if needed
  };
  base: {
    label: string;
    ref: string;
    sha: string;
    user: any; // Add proper type definition if needed
    repo: any; // Add proper type definition if needed
  };
  _links: {
    self: any; // Add proper type definition if needed
    html: any; // Add proper type definition if needed
    issue: any; // Add proper type definition if needed
    comments: any; // Add proper type definition if needed
    review_comments: any; // Add proper type definition if needed
    review_comment: any; // Add proper type definition if needed
    commits: any; // Add proper type definition if needed
    statuses: any; // Add proper type definition if needed
  };
  author_association: string;
  auto_merge: any; // Add proper type definition if needed
  active_lock_reason: any; // Add proper type definition if needed
  merged: boolean;
  mergeable: boolean;
  rebaseable: boolean;
  mergeable_state: string;
  merged_by: any; // Add proper type definition if needed
  comments: number;
  review_comments: number;
  maintainer_can_modify: boolean;
  commits: number;
  additions: number;
  deletions: number;
  changed_files: number;
}

export interface GithubRepository {
  id: number;
  node_id: string;
  name: string;
  full_name: string;
  private: boolean;
  owner: {
    login: string;
    id: number;
    node_id: string;
    avatar_url: string;
    gravatar_id: string;
    url: string;
    html_url: string;
    followers_url: string;
    following_url: string;
    gists_url: string;
    starred_url: string;
    subscriptions_url: string;
    organizations_url: string;
    repos_url: string;
    events_url: string;
    received_events_url: string;
    type: string;
    site_admin: boolean;
  };
  // Add more properties as needed
}

export interface GithubOrganization {
  login: string;
  id: number;
  node_id: string;
  url: string;
  repos_url: string;
  events_url: string;
  hooks_url: string;
  issues_url: string;
  members_url: string;
  public_members_url: string;
  avatar_url: string;
  description: string | null;
}

export interface GithubSender {
  login: string;
  id: number;
  node_id: string;
  avatar_url: string;
  gravatar_id: string;
  url: string;
  html_url: string;
  followers_url: string;
  following_url: string;
  gists_url: string;
  starred_url: string;
  subscriptions_url: string;
  organizations_url: string;
  repos_url: string;
  events_url: string;
  received_events_url: string;
  type: string;
  site_admin: boolean;
}

export interface GithubInstallation {
  id: number;
  node_id: string;
  // Add more properties as needed
}

/**
 * TODO figure out how to leverage prepackaged types rather than use these ones generated from
 * a scraped payload. The answers may lie here:
 *
 * https://github.com/octokit/webhooks.js/
 */
export interface GithubWebhookEvent {
  action: GithubEventAction;
  number: number;
  pull_request: GithubPullRequest;
  repository: GithubRepository;
  organization: GithubOrganization;
  sender: GithubSender;
  installation: GithubInstallation;
}

export enum GithubEventAction {
  CLOSED = 'closed',
}
