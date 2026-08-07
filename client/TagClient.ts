import {
  CreateTagGroupRequest,
  CreateTagGroupResponse,
  CreateTagRequest,
  CreateTagResponse,
  GetTagGroupResponse,
  ListTagGroupsResponse,
  TagGroupToken,
  TagToken,
  UpdateTagGroupRequest,
  UpdateTagGroupResponse,
  UpdateTagRequest,
} from '@shared/tags';
import { del, get, post, put } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { stringifyUrl } from 'query-string/base';

export function useListGroups() {
  const url = stringifyUrl({
    url: `/tags/groups`,
    query: {},
  });

  return useApi<ListTagGroupsResponse>(url);
}

export function listGroups() {
  const url = stringifyUrl({
    url: `/tags/groups`,
    query: {},
  });

  return get<ListTagGroupsResponse>(url);
}

export function createGroup(request: CreateTagGroupRequest) {
  return post<CreateTagGroupRequest, CreateTagGroupResponse>(
    `/tags/groups`,
    request,
  );
}

export function deleteGroup(groupToken: TagGroupToken) {
  return del(`/tags/group/${groupToken}`);
}

export function updateGroup(
  groupToken: TagGroupToken,
  request: UpdateTagGroupRequest,
) {
  return put<UpdateTagGroupRequest, UpdateTagGroupResponse>(
    `/tags/group/${groupToken}`,
    request,
  );
}

export function useGetGroup(groupToken: TagGroupToken) {
  const url = stringifyUrl({
    url: `/tags/group/${groupToken}`,
    query: {},
  });

  return useApi<GetTagGroupResponse>(url);
}

export function getGroup(groupToken: TagGroupToken) {
  const url = stringifyUrl({
    url: `/tags/group/${groupToken}`,
    query: {},
  });

  return get<GetTagGroupResponse>(url);
}

export function update(request: UpdateTagRequest) {
  return put<UpdateTagRequest>(`/tags/:token`, request);
}

export function create(request: CreateTagRequest) {
  return post<CreateTagRequest, CreateTagResponse>(`/tags`, request);
}

export function deleteTag(token: TagToken) {
  return del(`/tags/${token}`);
}
