import { INotification } from '@shared/notitifications';
import { post } from '@web/common/api';

export function resendNotification(notificationToken: INotification['token']) {
  return post<{}>(`/email/notifications/${notificationToken}/resend`);
}
