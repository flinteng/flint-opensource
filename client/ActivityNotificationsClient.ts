import { OrganizationToken } from '@shared/types';
import { post } from '@web/common/api';

export function sendActivityNotifications(
  organizationToken: OrganizationToken,
) {
  return post<{ organizationToken: `o_${string}` }>(
    `/activity/sendActivityNotifications`,
    { organizationToken: organizationToken },
  );
}
