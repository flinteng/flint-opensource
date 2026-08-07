import {
  GetReflectionResponse,
  ListReflectionsResponse,
  NewReflectionRequest,
  NewReflectionResponse,
  ReflectionToken,
  UpdateReflectionRequest,
  UpdateReflectionResponse,
} from '@shared/reflections';
import { UserToken } from '@shared/types';
import { get, post, put } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { stringifyUrl } from 'query-string/base';

export function clientNew(request: NewReflectionRequest) {
  return post<NewReflectionRequest, NewReflectionResponse>(
    `/reflections`,
    request,
  );
}

export function useFind(token: ReflectionToken) {
  const url = stringifyUrl({
    url: `/reflections/${token}`,
    query: {},
  });

  return useApi<GetReflectionResponse>(url);
}

export function find(token: ReflectionToken) {
  const url = stringifyUrl({
    url: `/reflections/${token}`,
    query: {},
  });

  return get<GetReflectionResponse>(url);
}

export function update(
  token: ReflectionToken,
  request: UpdateReflectionRequest,
) {
  return put<UpdateReflectionRequest, UpdateReflectionResponse>(
    `/reflections/${token}`,
    request,
  );
}

export function useList(targetUserToken?: UserToken) {
  const url = stringifyUrl({
    url: `/reflections`,
    query: {
      userToken: targetUserToken,
    },
  });

  return useApi<ListReflectionsResponse>(url);
}

export function list(targetUserToken?: UserToken) {
  const url = stringifyUrl({
    url: `/reflections`,
    query: {
      userToken: targetUserToken,
    },
  });

  return get<ListReflectionsResponse>(url);
}
