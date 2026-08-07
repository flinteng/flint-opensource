import { UserToken } from '@shared/types';
import { post } from '@web/common/api';

export function deactivateUser(userToken: UserToken) {
  return post<{}, void>(`/deactivation/users/${userToken}`);
}
