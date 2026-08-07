import { Endpoints } from '@octokit/types';

export type GithubUser = Endpoints['GET /user']['response']['data'];
export type GithubSearchItem =
  Endpoints['GET /search/issues']['response']['data']['items'][number];

export interface IGithubInstallResponse {
  installUrl?: string;
  repositories?: Array<{ name: string; owner: string }>;
  installationId?: number;
}
