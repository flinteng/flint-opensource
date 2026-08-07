import { IReactionsResponse } from '@shared/reactions';
import { get, put } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { stringifyUrl } from 'query-string/base';

export function useGetImpactReactions(entityToken: string) {
  const url = stringifyUrl({
    url: `/reactions/${entityToken}`,
    query: {},
  });

  return useApi<IReactionsResponse>(url);
}

export function getImpactReactions(entityToken: string) {
  const url = stringifyUrl({
    url: `/reactions/${entityToken}`,
    query: {},
  });

  return get<IReactionsResponse>(url);
}

export function setImpactReactions(entityToken: string, reactions: string[]) {
  return put<string[]>(`/reactions/${entityToken}`, reactions);
}
