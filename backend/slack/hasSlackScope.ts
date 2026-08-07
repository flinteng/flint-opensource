import { ISlackAccess } from '@shared/types';

export const hasSlackScope = (slackAccess: ISlackAccess, scope: string) => {
  const scopes = slackAccess.scope?.split(',') ?? [];
  return scopes.includes(scope);
};
