import { ScheduledEventToken } from '@shared/scheduled_event';
import { post } from '@web/common/api';

export function processScheduledEvent(
  scheduledEventToken: ScheduledEventToken,
) {
  return post<{}>(`/scheduled-events/${scheduledEventToken}`);
}
