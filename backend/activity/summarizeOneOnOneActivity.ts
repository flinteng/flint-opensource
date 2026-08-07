import {
  ActionItemToken,
  AgendaItemToken,
  OneOnOneRelationshipToken,
} from '@shared/one-on-one';
import { groupBy } from 'lodash';

import {
  ActivityEvent,
  OneOnOneActivityEventType,
} from './activity_event.entity';

export interface ItemActivity {
  created?: boolean;
  notes?: boolean;
  completed?: boolean;
}
export interface OneOnOneActivitySummary {
  sharedNotesUpdated: boolean;
  itemUpdates: Record<AgendaItemToken | ActionItemToken, ItemActivity>;
}

export const summarizeOneOnOneActivity = (activityEvents: ActivityEvent[]) => {
  const activitySummaries: Record<
    OneOnOneRelationshipToken,
    OneOnOneActivitySummary
  > = {};
  const eventsByRelationship = groupBy(activityEvents, 'relationshipToken');
  const relationshipTokens: OneOnOneRelationshipToken[] = Object.keys(
    eventsByRelationship,
  ) as any;
  for (const relationshipToken of relationshipTokens) {
    activitySummaries[relationshipToken] = {
      sharedNotesUpdated: false,
      itemUpdates: {},
    };
    for (const activityEvent of eventsByRelationship[relationshipToken]) {
      switch (activityEvent.type) {
        case OneOnOneActivityEventType.UPDATE_SHARED_NOTES:
          activitySummaries[relationshipToken].sharedNotesUpdated = true;
          break;
        case OneOnOneActivityEventType.ADD_AGENDA_ITEM:
          assignItemUpdate(
            activitySummaries[relationshipToken],
            activityEvent.agendaItemToken,
            {
              created: true,
            },
          );
          break;
        case OneOnOneActivityEventType.ADD_AGENDA_ITEM_NOTE:
          assignItemUpdate(
            activitySummaries[relationshipToken],
            activityEvent.agendaItemToken,
            {
              notes: true,
            },
          );
          break;
        case OneOnOneActivityEventType.COMPLETE_AGENDA_ITEM:
          assignItemUpdate(
            activitySummaries[relationshipToken],
            activityEvent.agendaItemToken,
            {
              completed: true,
            },
          );
          break;
        case OneOnOneActivityEventType.ADD_ACTION_ITEM:
          assignItemUpdate(
            activitySummaries[relationshipToken],
            activityEvent.actionItemToken,
            {
              created: true,
            },
          );
          break;
        case OneOnOneActivityEventType.ADD_ACTION_ITEM_NOTE:
          assignItemUpdate(
            activitySummaries[relationshipToken],
            activityEvent.actionItemToken,
            {
              notes: true,
            },
          );
          break;
        case OneOnOneActivityEventType.COMPLETE_ACTION_ITEM:
          assignItemUpdate(
            activitySummaries[relationshipToken],
            activityEvent.actionItemToken,
            {
              completed: true,
            },
          );
          break;
      }
    }
  }

  return activitySummaries;
};

const assignItemUpdate = (
  activitySummary: OneOnOneActivitySummary,
  token: AgendaItemToken | ActionItemToken,
  updates: ItemActivity,
) => {
  if (!activitySummary.itemUpdates[token]) {
    activitySummary.itemUpdates[token] = {};
  }

  activitySummary.itemUpdates[token] = {
    ...activitySummary.itemUpdates[token],
    ...updates,
  };
};
