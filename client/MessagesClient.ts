import { SendMessageRequest } from '@shared/messages';
import { post } from '@web/common/api';

export function sendMessage(request: SendMessageRequest) {
  return post<SendMessageRequest>(`/messages`, request);
}
