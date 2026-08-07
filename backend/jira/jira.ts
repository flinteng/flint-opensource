import { OrganizationToken, UserToken } from '@shared/types';
import { addDays, addSeconds } from 'date-fns';
import { DeepPartial } from 'typeorm';

import { JiraAccess } from './jira-access.entity';
import { REFRESH_TOKEN_EXPIRATION_DAYS } from './jira-access.service';

export const JIRA_CLOUD_AUTH_BASE_URL = 'https://auth.atlassian.com';
export const JIRA_CLOUD_API_BASE_URL = 'https://api.atlassian.com';

export interface CreateAccessTokenResponse {
  access_token: string;
  refresh_token: string;
  // Seconds before access_token expires.
  expires_in: number;
  scope: string;
}

export const updatedAccess = ({
  now,
  userToken,
  organizationToken,
  access,
  response,
}: {
  now: Date;
  userToken?: UserToken;
  organizationToken: OrganizationToken;
  access: JiraAccess | null;
  response: CreateAccessTokenResponse;
}): DeepPartial<JiraAccess> => {
  if (!access) {
    return {
      token: JiraAccess.generateToken(),
      organizationToken,
      linkedByUserToken: userToken,
      linkedAt: new Date(),
      rawAccessToken: response.access_token,
      rawRefreshToken: response.refresh_token,
      accessTokenExpiresAt: addSeconds(now, response.expires_in),
      refreshTokenExpiresAt: addDays(now, REFRESH_TOKEN_EXPIRATION_DAYS),
    };
  }

  access.rawAccessToken = response.access_token;
  access.rawRefreshToken = response.refresh_token;
  access.accessTokenExpiresAt = addSeconds(now, response.expires_in);

  return access;
};
