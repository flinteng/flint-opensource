import { OrganizationToken } from '@shared/types';
import { WorkdayFakePayloadToken } from '@shared/workday';
import { post } from '@web/common/api';

export function syncOrganizationUsers(organizationToken: OrganizationToken) {
  return post<{}>(`/user-syncing/${organizationToken}/sync/users`);
}

export function syncWithWorkday(
  organizationToken: OrganizationToken,
  fakePayloadToken: WorkdayFakePayloadToken,
) {
  return post<{}>(
    `/user-syncing/${organizationToken}/sync/workday/${fakePayloadToken}`,
  );
}
