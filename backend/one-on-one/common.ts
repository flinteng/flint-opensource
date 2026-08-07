import { mapByToken } from '@shared/mapByToken';
import {
  IActionItem,
  IAgendaItem,
  IOneOnOne,
  IOneOnOneDetails,
} from '@shared/one-on-one';
import { IOrganizationMember } from '@shared/types';
import { instanceToPlain } from 'class-transformer';
import { filter } from 'lodash';

import { OneOnOne } from './one-on-one.entity';

export const sortedAgendaItems = (oneOnOne: IOneOnOne): IAgendaItem[] => {
  const itemMap = mapByToken(oneOnOne.agenda);
  const sortedAgendaItems = filter(
    oneOnOne.sortedAgenda.map((token) => itemMap.get(token)),
  );
  return normalizeAgendaItems(sortedAgendaItems);
};

export const sortedActionItems = (oneOnOne: IOneOnOne): IActionItem[] => {
  const itemMap = mapByToken(oneOnOne.actionItems);
  const sortedActionItems = filter(
    oneOnOne.sortedActionItems.map((token) => itemMap.get(token)),
  );
  return sortedActionItems;
};

// Normalizes all agenda items to have the 'text' field set
// using linked entities (journal entries).
// This does not mutate the passed in objects.
export function normalizeAgendaItems(
  agendaItems: IAgendaItem[],
): IAgendaItem[] {
  return agendaItems.map((a) => {
    return {
      ...a,
      text: agendaItemText(a),
    };
  });
}

function agendaItemText(agendaItem: IAgendaItem): string {
  if (agendaItem.journalEntries.length > 0) {
    return `Review journal entry: ${agendaItem.journalEntries[0].title}`;
  }
  if (agendaItem.goals.length > 0) {
    return `Review goal: ${agendaItem.goals[0].title}`;
  }
  return agendaItem.text;
}

// Returns an `IOneOnOneDetails` with the appropriate user's
// `privateNote` set. This does not mutate the `OneOnOne` passed in.
export function toOneOnOneDetails(
  currentUser: IOrganizationMember,
  oneOnOne: OneOnOne,
): IOneOnOneDetails {
  let sharedNotes = '';
  let otherSharedNotes = '';

  let ownerPrivateNote = oneOnOne.ownerPrivateNote;
  if (currentUser.token !== oneOnOne.ownerUserToken) {
    ownerPrivateNote = undefined;
  } else {
    sharedNotes = oneOnOne.ownerSharedNote ?? '';
    otherSharedNotes = oneOnOne.counterpartSharedNote ?? '';
  }

  let counterpartPrivateNote = oneOnOne.counterpartPrivateNote;
  if (currentUser.token !== oneOnOne.counterpartUserToken) {
    counterpartPrivateNote = undefined;
  } else {
    sharedNotes = oneOnOne.counterpartSharedNote ?? '';
    otherSharedNotes = oneOnOne.ownerSharedNote ?? '';
  }

  if (
    oneOnOne.ownerUserToken !== currentUser.token &&
    oneOnOne.counterpartUserToken !== currentUser.token
  ) {
    sharedNotes = '';
    otherSharedNotes = '';
  }

  if (typeof oneOnOne.relationship?.daysOfWeek === 'number') {
    oneOnOne.relationship.daysOfWeek = [oneOnOne.relationship.daysOfWeek];
  }

  const sanitized = instanceToPlain(oneOnOne) as any;
  return {
    ...sanitized,
    privateNote: ownerPrivateNote ?? counterpartPrivateNote,
    sharedNotes,
    otherSharedNotes,
    agenda: normalizeAgendaItems(oneOnOne.agenda),
  };
}
