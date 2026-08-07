import { INotification } from '@shared/notitifications';
import { ISearchResults, OrganizationToken, UserToken } from '@shared/types';
import { del, get, patch, post } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { stringifyUrl } from 'query-string/base';

export function searchNotifications(
  skip: number,
  limit: number,
  organizationToken?: OrganizationToken,
  userToken?: UserToken,
) {
  return post<
    {
      skip: number;
      limit: number;
      organizationToken: `o_${string}`;
      userToken: `u_${string}`;
    },
    ISearchResults<INotification>
  >(`/notifications/search`, {
    skip: skip,
    limit: limit,
    organizationToken: organizationToken,
    userToken: userToken,
  });
}

export function useGetUserNotifications(userToken: UserToken) {
  const url = stringifyUrl({
    url: `/notifications/users/${userToken}`,
    query: {},
  });

  return useApi<ISearchResults<INotification>>(url);
}

export function getUserNotifications(userToken: UserToken) {
  const url = stringifyUrl({
    url: `/notifications/users/${userToken}`,
    query: {},
  });

  return get<ISearchResults<INotification>>(url);
}

export function addTemplate(type: string, blocks: string) {
  return post<{
    type: string;
    blocks: string;
  }>(`/notifications/templates`, {
    type: type,
    blocks: blocks,
  });
}

export function updateTemplate(
  notificationTemplateToken: string,
  type: string,
  blocks: string,
) {
  return patch<{
    type: string;
    blocks: string;
  }>(`/notifications/templates/${notificationTemplateToken}`, {
    type: type,
    blocks: blocks,
  });
}

export function deleteTemplate(notificationTemplateToken: string) {
  return del(`/notifications/templates/${notificationTemplateToken}`);
}

export function sendSandboxInvite(
  userToken: UserToken,
  email: string,
  name: string,
) {
  return post<{
    userToken: `u_${string}`;
    email: string;
    name: string;
  }>(`/notifications/sandbox-invite`, {
    userToken: userToken,
    email: email,
    name: name,
  });
}
