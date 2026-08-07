import { IOrganization, OrganizationToken } from '@shared/types';
import { del, get, patch, post } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { stringifyUrl } from 'query-string/base';

export function create(attributes: Partial<IOrganization>) {
  return post<Partial<IOrganization>>(`/organizations`, attributes);
}

export function update(
  organizationToken: OrganizationToken,
  attributes: Partial<IOrganization>,
) {
  return patch<Partial<IOrganization>>(
    `/organizations/${organizationToken}`,
    attributes,
  );
}

export function useOrganization(organizationToken: OrganizationToken) {
  const url = stringifyUrl({
    url: `/organizations/${organizationToken}`,
    query: {},
  });

  return useApi<IOrganization>(url);
}

export function organization(organizationToken: OrganizationToken) {
  const url = stringifyUrl({
    url: `/organizations/${organizationToken}`,
    query: {},
  });

  return get<IOrganization>(url);
}

export function activate(organizationToken: OrganizationToken) {
  return post<{}>(`/organizations/${organizationToken}/activation`);
}

export function deactivate(organizationToken: OrganizationToken) {
  return del(`/organizations/${organizationToken}/activation`);
}

export function remove(organizationToken: OrganizationToken) {
  return del(`/organizations/${organizationToken}`);
}
