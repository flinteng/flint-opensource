import { IGithubPull } from '@shared/github';
import { ISearchResults, OrganizationToken, UserMapItem } from '@shared/types';
import { post } from '@web/common/api';

export function seedPullRequests(
  mergedDateString: string,
  organizationToken?: OrganizationToken,
) {
  return post<{
    mergedDate: string;
    organizationToken: `o_${string}`;
  }>(`/github/pulls/seed`, {
    mergedDate: mergedDateString,
    organizationToken: organizationToken,
  });
}

export function searchPullRequests(
  skip: number,
  limit: number,
  organizationToken?: OrganizationToken,
) {
  return post<
    {
      skip: number;
      limit: number;
      organizationToken: `o_${string}`;
    },
    ISearchResults<IGithubPull>
  >(`/github/pulls/search`, {
    skip: skip,
    limit: limit,
    organizationToken: organizationToken,
  });
}

export function searchMembers(
  skip: number,
  limit: number,
  showAllUsers: boolean,
  organizationToken?: OrganizationToken,
) {
  return post<
    {
      skip: number;
      limit: number;
      showAllUsers: boolean;
      organizationToken: `o_${string}`;
    },
    ISearchResults<UserMapItem>
  >(`/github/members/search`, {
    skip: skip,
    limit: limit,
    showAllUsers: showAllUsers,
    organizationToken: organizationToken,
  });
}
