import { SurveyCycleToken } from './surveys';
import { UserToken } from './types';

export interface SendMessageRequest {
  audience: MessageAudience;
  markdown: string;
}

export type MessageAudience = UserToken | SurveyCycleToken;

export const messageHeaderPrefix = `You've received a new message from`;
