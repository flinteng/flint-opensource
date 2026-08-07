import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IAccessibleResource, ISearchJqlIssue } from '@shared/jira';
import { OrganizationToken } from '@shared/types';
import { RawAxiosRequestHeaders } from 'axios';
import { isBefore } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { join as joinPath } from 'node:path/posix';
import qs from 'qs';
import { Repository } from 'typeorm';

import { JIRA_CLOUD_API_BASE_URL } from '../jira';
import { JiraAccess } from '../jira-access.entity';

@Injectable()
export class JiraClient {
  constructor(
    @InjectRepository(JiraAccess)
    private readonly repository: Repository<JiraAccess>,
    private readonly httpService: HttpService,
  ) {}

  async isJiraConnected(
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const access = await this.getJiraAccess(organizationToken);
    if (!access) {
      return false;
    }
    return isAccessValid(access);
  }

  async findJiraTickets(
    organizationToken: OrganizationToken,
    statusCategory: 'Done',
    startDate: Date,
    endDate: Date,
  ): Promise<ISearchJqlIssue[]> {
    const allIssues: ISearchJqlIssue[] = [];
    const sites = await this.fetchJiraSites(organizationToken);

    for (const site of sites) {
      const { serverTimeZone } = await this.fetchServerInfo(
        organizationToken,
        site.id,
      );

      const jiraStartDate = formatJiraDate(startDate, serverTimeZone);
      const jiraEndDate = formatJiraDate(endDate, serverTimeZone);

      const jql = `statusCategory = ${statusCategory} and resolved> "${jiraStartDate}" and resolved < "${jiraEndDate}"`;
      const issues = await this.fetchByJql(organizationToken, site, jql);
      allIssues.push(...issues);
    }

    return allIssues;
  }

  async fetchJiraSites(
    organizationToken: OrganizationToken,
  ): Promise<IAccessibleResource[]> {
    const access = await this.assertJiraAccess(organizationToken);
    const axios = this.httpService.axiosRef;
    const { data: resources } = await axios.get<GetAccessibleResourcesResponse>(
      `${JIRA_CLOUD_API_BASE_URL}/oauth/token/accessible-resources`,
      {
        headers: generateHeaders(access),
      },
    );
    const jiraResources = resources.filter((r) =>
      r.scopes.some((scope) => scope.includes('jira')),
    );
    return jiraResources;
  }

  private async fetchServerInfo(
    organizationToken: OrganizationToken,
    siteId: string,
  ): Promise<GetJiraServiceInfoResponse> {
    const access = await this.assertJiraAccess(organizationToken);
    const axios = this.httpService.axiosRef;
    const { data: response } = await axios.get<GetJiraServiceInfoResponse>(
      `${JIRA_CLOUD_API_BASE_URL}/ex/jira/${siteId}/rest/api/3/serverInfo`,
      {
        headers: generateHeaders(access),
      },
    );

    return response;
  }

  private async fetchByJql(
    organizationToken: OrganizationToken,
    site: IAccessibleResource,
    jql: string,
  ): Promise<ISearchJqlIssue[]> {
    const access = await this.assertJiraAccess(organizationToken);
    const issues: ISearchJqlIssue[] = [];

    const siteBaseUrl = new URL(site.url);

    let nextPageToken: string | undefined;
    do {
      const response = await this.searchJqlPaginated(
        site.id,
        access,
        jql,
        nextPageToken,
      );
      nextPageToken = response.nextPageToken;
      issues.push(
        ...response.issues.map((issue) => {
          siteBaseUrl.pathname = joinPath(`/browse/${issue.key}`);
          return {
            ...issue,
            permalink: siteBaseUrl.toString(),
          };
        }),
      );
    } while (nextPageToken);

    return issues;
  }

  private async assertJiraAccess(
    organizationToken: OrganizationToken,
  ): Promise<JiraAccess> {
    const access = await this.getJiraAccess(organizationToken);
    if (!access) {
      throw new Error(`Jira is not configured for ${organizationToken}`);
    }
    if (!isAccessValid(access)) {
      throw new Error(
        `Jira access is not valid for ${organizationToken}. Refresh expiration: ${access.refreshTokenExpiresAt.getTime()} Access expiration: ${access.accessTokenExpiresAt.getTime()}`,
      );
    }
    return access;
  }

  private async getJiraAccess(
    organizationToken: OrganizationToken,
  ): Promise<JiraAccess | null> {
    return await this.repository.findOne({
      where: {
        organizationToken,
      },
    });
  }

  // https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/#api-rest-api-3-search-jql-get
  private async searchJqlPaginated(
    siteId: string,
    access: JiraAccess,
    jql: string,
    nextPageToken?: string,
  ): Promise<SearchJqlResponse> {
    const axios = this.httpService.axiosRef;
    const query = qs.stringify({
      nextPageToken,
      jql,
      fields: '*all',
    });
    const { data: response } = await axios.get<SearchJqlResponse>(
      `${JIRA_CLOUD_API_BASE_URL}/ex/jira/${siteId}/rest/api/3/search/jql?${query}`,
      {
        headers: generateHeaders(access),
      },
    );

    return response;
  }
}

const formatJiraDate = (date: Date, jiraLocale: string): string => {
  return formatInTimeZone(date, jiraLocale, 'yyyy-MM-dd HH:mm');
};

const isAccessValid = (access: JiraAccess): boolean =>
  isBefore(new Date(), access.refreshTokenExpiresAt) &&
  isBefore(new Date(), access.accessTokenExpiresAt);

const generateHeaders = (access: JiraAccess): RawAxiosRequestHeaders => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${access.rawAccessToken}`,
});

interface SearchJqlResponse {
  issues: Array<Omit<ISearchJqlIssue, 'permalink'>>;
  nextPageToken: string;
}

type GetAccessibleResourcesResponse = IAccessibleResource[];

export interface GetJiraServiceInfoResponse {
  baseUrl: string;
  buildDate: string;
  buildNumber: number;
  defaultLocale: {
    locale: string;
  };
  displayUrl: string;
  serverTime: string;
  serverTimeZone: string;
  version: string;
  versionNumbers: number[];
}
