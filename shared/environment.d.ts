declare global {
  namespace NodeJS {
    interface ProcessEnv {
      FLINT_WEB_URL: string;
      SLACK_MESSAGE_LOAD_THROTTLE: string;
      JIRA_CALLBACK_URL: string;
      JIRA_STATE_SECRET: string;
      JIRA_CLIENT_ID: string;
      JIRA_CLIENT_SECRET: string;
      GITHUB_APP_ID: string;
      GITHUB_CLIENT_ID: string;
      GITHUB_REDIRECT_URI: string;
      GITHUB_APP_PRIVATE_KEY_PATH: string;
      GITHUB_APP_INSTALL_URL: string;
    }
  }
}

export {};
