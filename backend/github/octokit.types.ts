import { GetResponseDataTypeFromEndpointMethod } from '@octokit/types';
import { Octokit } from 'octokit';

const octokitTypeInstance = new Octokit();
export type ListPullRequest = GetResponseDataTypeFromEndpointMethod<
  typeof octokitTypeInstance.rest.pulls.list
>[number];
export type GetPullRequest = GetResponseDataTypeFromEndpointMethod<
  typeof octokitTypeInstance.rest.pulls.get
>;
export type OrganizationMember = GetResponseDataTypeFromEndpointMethod<
  typeof octokitTypeInstance.rest.orgs.listMembers
>[number];
