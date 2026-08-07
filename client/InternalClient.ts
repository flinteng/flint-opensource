import { IFeatureOverride } from '@shared/features';
import { OrganizationToken, UserToken } from '@shared/types';
import { patch, post } from '@web/common/api';

export function sendCreateReminder(userToken: UserToken) {
  return post<{}>(
    `/internal/notifications/users/${userToken}/sendCreateReminder`,
  );
}

export function sendSuggestEntry(userToken: UserToken) {
  return post<{}>(
    `/internal/notifications/users/${userToken}/sendSuggestEntry`,
  );
}

export function updateOrganizationFeatures(
  organizationToken?: OrganizationToken,
  overrides?: IFeatureOverride[],
) {
  return patch<{ overrides: IFeatureOverride[] }>(
    `/internal/organization/${organizationToken}/features`,
    { overrides: overrides },
  );
}
