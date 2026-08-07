import { TaskToken } from '@shared/types';
import { put } from '@web/common/api';

export function completeTask(taskToken: TaskToken) {
  return put<{}>(`/tasks/${taskToken}/complete`);
}

export function declineTask(taskToken: TaskToken) {
  return put<{}>(`/tasks/${taskToken}/decline`);
}
