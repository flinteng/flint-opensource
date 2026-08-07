import { IOrganization, IUser } from '@shared/types';
import { post } from '@web/common/api';

export function omnisearch(query: string) {
  return post<{ query: string }, (IUser | IOrganization)[]>(`/omnisearch`, {
    query: query,
  });
}
