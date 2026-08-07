import { GoalToken } from '@shared/goals';
import { groupBy } from 'lodash';

import { ActivityEvent, GoalActivityEventType } from './activity_event.entity';

export interface GoalActivitySummary {
  statusUpdated: boolean;
  dueDateUpdated: boolean;
  commentsAdded: number;
  created: boolean;
  contentUpdated: boolean;
}

export const summarizeGoalActivity = (activityEvents: ActivityEvent[]) => {
  const goalActivitySummaries: Record<GoalToken, GoalActivitySummary> = {};
  const eventsByGoal = groupBy(activityEvents, 'goalToken');
  const goalTokens: GoalToken[] = Object.keys(eventsByGoal) as any;
  for (const goalToken of goalTokens) {
    goalActivitySummaries[goalToken] = {
      statusUpdated: false,
      dueDateUpdated: false,
      commentsAdded: 0,
      created: false,
      contentUpdated: false,
    };
    for (const activityEvent of eventsByGoal[goalToken]) {
      switch (activityEvent.type) {
        case GoalActivityEventType.GOAL_CREATED:
          goalActivitySummaries[goalToken].created = true;
          break;
        case GoalActivityEventType.GOAL_COMMENT:
          goalActivitySummaries[goalToken].commentsAdded++;
          break;
        case GoalActivityEventType.GOAL_CONTENT_UPDATED:
          goalActivitySummaries[goalToken].contentUpdated = true;
          break;
        case GoalActivityEventType.GOAL_DUE_DATE_UPDATED:
          goalActivitySummaries[goalToken].dueDateUpdated = true;
          break;
        case GoalActivityEventType.GOAL_STATUS_UPDATED:
          goalActivitySummaries[goalToken].statusUpdated = true;
          break;
      }
    }
  }

  return goalActivitySummaries;
};
