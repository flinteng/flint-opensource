export type ChatCompletionToken = `cc_${string}`;
export interface IChatCompletion {
  token: ChatCompletionToken;
  response?: string;
  error?: string;
  type: ChatCompletionType;
}
export enum ChatCompletionType {
  SLACK_MESSAGE_SUGGESTED_ENTRY = 'SLACK_MESSAGE_SUGGESTED_ENTRY',
  PULL_REQUEST_SUGGESTED_ENTRY = 'PULL_REQUEST_SUGGESTED_ENTRY',
  PERFORMANCE_SUMMARY_RESPONSE = 'PERFORMANCE_SUMMARY_RESPONSE',
}
