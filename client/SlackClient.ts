import { INotification } from '@shared/notitifications';
import { GetSlackAccessResponse } from '@shared/slack';
import { OrganizationToken, UserToken } from '@shared/types';
import { del, get, post, put } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { stringifyUrl } from 'query-string/base';

export function removeInstall(organizationToken: OrganizationToken) {
  return del(`/slack/${organizationToken}/install`);
}

export function testOrganizationSlackAccess(
  organizationToken: OrganizationToken,
) {
  return put<{}>(`/slack/${organizationToken}/test`);
}

export function useGetSlackAccess(organizationToken: OrganizationToken) {
  const url = stringifyUrl({
    url: `/slack/${organizationToken}/access`,
    query: {},
  });

  return useApi<GetSlackAccessResponse>(url);
}

export function getSlackAccess(organizationToken: OrganizationToken) {
  const url = stringifyUrl({
    url: `/slack/${organizationToken}/access`,
    query: {},
  });

  return get<GetSlackAccessResponse>(url);
}

export function sendNotificationTemplatePreview(
  blocks?: string,
  placeholderValues?: Record<string, string>,
  notificationTemplateToken?: string,
  userToken?: UserToken,
) {
  return post<{
    blocks: string;
    placeholderValues: Record<string, string>;
    notificationTemplateToken: string;
    userToken: `u_${string}`;
  }>(`/slack/send-preview`, {
    blocks: blocks,
    placeholderValues: placeholderValues,
    notificationTemplateToken: notificationTemplateToken,
    userToken: userToken,
  });
}

export function sendNotificationTemplate(
  notificationTemplateToken?: string,
  userToken?: UserToken,
  placeholderValues?: Record<string, string>,
) {
  return post<{
    notificationTemplateToken: string;
    userToken: `u_${string}`;
    placeholderValues: Record<string, string>;
  }>(`/slack/send-notification`, {
    notificationTemplateToken: notificationTemplateToken,
    userToken: userToken,
    placeholderValues: placeholderValues,
  });
}

export function resendNotification(notificationToken: INotification['token']) {
  return post<{}>(`/slack/notifications/${notificationToken}/resend`);
}
