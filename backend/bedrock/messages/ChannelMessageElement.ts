import { MessageElement } from '@slack/web-api/dist/response/ConversationsHistoryResponse';

export interface ChannelMessageElement extends MessageElement {
  channel: string;
}
