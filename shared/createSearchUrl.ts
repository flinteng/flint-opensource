import { OrganizationToken, UserRole } from '@shared/types';

export interface SearchUrlParams {
  search?: string;
  skip: number;
  limit: number;
  organization?: OrganizationToken;
  role?: UserRole;
}

export const createSearchUrl = (params: SearchUrlParams) =>
  `/users?${stringify(params)}`;

function stringify(obj) {
  const keys = Object.keys(obj);
  const parts = keys
    .map((key) =>
      obj[key] !== undefined ? `${key}=${encodeURIComponent(obj[key])}` : '',
    )
    .filter((part) => !!part);
  return parts.join('&');
}
