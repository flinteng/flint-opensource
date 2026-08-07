import { ISuggestedEntry, ImpactToken } from '@shared/impacts';
import { UserToken } from '@shared/types';

export const journalUrl = `${process.env.FLINT_WEB_URL}/journal`;
export const suggestEntryUrl = `${journalUrl}/suggest`;
export const viewEntryUrl = (token: ImpactToken) => `${journalUrl}/${token}`;
export const journalNewUrl = `${journalUrl}/new`;
export const journalSuggestionUrl = (
  suggestedEntryToken: ISuggestedEntry['token'],
) => `${journalNewUrl}?suggestion=${suggestedEntryToken}`;
export const requestsJournalUrl = `${process.env.FLINT_WEB_URL}/requests/journal`;
export const teamMembersUrl = `${process.env.FLINT_WEB_URL}/team/members`;
export const teamUserJournalUrl = (userToken: UserToken) =>
  `${process.env.FLINT_WEB_URL}/team/${userToken}/journal`;
export const teamJournalEntryUrl = (
  userToken: UserToken,
  impactToken: string,
) => `${process.env.FLINT_WEB_URL}/team/${userToken}/journal/${impactToken}`;
