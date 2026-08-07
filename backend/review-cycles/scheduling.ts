import { IReviewCycle, ReviewCycleEventType } from '@shared/review-cycles';
import { addBusinessDays, isAfter, max, subBusinessDays } from 'date-fns';

import { IReviewCycleEventDate } from './groupByDate';
import { isEqualDateOrDateString } from './isEqualDateOrDateString';

export const cycleStartEventDates = (
  startDate: Date,
  startedDate?: Date,
): IReviewCycleEventDate[] => {
  if (startedDate) {
    return [];
  } else {
    return [
      {
        date: startDate,
        types: [
          ReviewCycleEventType.START_REVIEW_CYCLE,
          ReviewCycleEventType.CYCLE_INTRO,
        ],
      },
    ];
  }
};

export const peerEventDates = ({
  peerReviewCycleEnabled,
  peerSelectionStartDate,
  peerSelectionEndDate,
  peerFeedbackStartDate,
  peerFeedbackEndDate,
  peerReviewCycleStarted,
  peerReviewFeedbackRequested,
}: Pick<
  IReviewCycle,
  | 'peerReviewCycleEnabled'
  | 'peerSelectionStartDate'
  | 'peerSelectionEndDate'
  | 'peerFeedbackStartDate'
  | 'peerFeedbackEndDate'
  | 'peerReviewCycleStarted'
  | 'peerReviewFeedbackRequested'
>): IReviewCycleEventDate[] => {
  if (!peerReviewCycleEnabled) {
    return [];
  }
  const dates: IReviewCycleEventDate[] = [];
  if (!peerReviewCycleStarted) {
    dates.push({
      date: peerSelectionStartDate,
      types: [ReviewCycleEventType.START_PEER_REVIEW_CYCLE],
    });
  }
  if (!isEqualDateOrDateString(peerSelectionStartDate, peerSelectionEndDate)) {
    dates.push({
      date: peerSelectionEndDate,
      types: [ReviewCycleEventType.PEER_SELECTION_REMINDER],
    });
  }
  if (!peerReviewFeedbackRequested) {
    dates.push({
      date: peerFeedbackStartDate,
      types: [ReviewCycleEventType.SEND_PEER_FEEDBACK_REQUESTS],
    });
  }

  const firstReminderDate = subBusinessDays(peerFeedbackEndDate, 2);
  if (isAfter(firstReminderDate, peerFeedbackStartDate)) {
    dates.push({
      date: firstReminderDate,
      types: [ReviewCycleEventType.FEEDBACK_REQUEST_REMINDER],
    });
  }

  dates.push({
    date: peerFeedbackEndDate,
    types: [ReviewCycleEventType.FEEDBACK_REQUEST_DUE_REMINDER],
  });

  const overdueReminderDate = addBusinessDays(peerFeedbackEndDate, 2);
  dates.push({
    date: overdueReminderDate,
    types: [ReviewCycleEventType.FEEDBACK_REQUEST_OVERDUE_REMINDER],
  });

  return dates;
};

export const upwardEventDates = (
  {
    upwardReviewCycleEnabled,
    upwardFeedbackStartDate,
    upwardFeedbackEndDate,
    upwardReviewCycleStarted,
    upwardReviewFeedbackRequested,
  }: Pick<
    IReviewCycle,
    | 'upwardReviewCycleEnabled'
    | 'upwardFeedbackStartDate'
    | 'upwardFeedbackEndDate'
    | 'upwardReviewCycleStarted'
    | 'upwardReviewFeedbackRequested'
  >,
  startDate: Date,
): IReviewCycleEventDate[] => {
  if (!upwardReviewCycleEnabled) {
    return [];
  }
  const dates: IReviewCycleEventDate[] = [];
  if (!upwardReviewCycleStarted) {
    dates.push({
      date: startDate,
      types: [ReviewCycleEventType.START_UPWARD_REVIEW_CYCLE],
    });
  }
  if (!upwardReviewFeedbackRequested) {
    dates.push({
      date: upwardFeedbackStartDate,
      types: [ReviewCycleEventType.SEND_UPWARD_FEEDBACK_REQUESTS],
    });
  }

  const firstReminderDate = subBusinessDays(upwardFeedbackEndDate, 2);
  if (isAfter(firstReminderDate, upwardFeedbackStartDate)) {
    dates.push({
      date: firstReminderDate,
      types: [ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_REMINDER],
    });
  }

  dates.push({
    date: upwardFeedbackEndDate,
    types: [ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_DUE_REMINDER],
  });

  const overdueReminderDate = addBusinessDays(upwardFeedbackEndDate, 2);
  dates.push({
    date: overdueReminderDate,
    types: [ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_OVERDUE_REMINDER],
  });

  return dates;
};

export const selfReviewEventDates = ({
  selfReflectionCycleEnabled,
  selfReviewStartDate,
  selfReviewEndDate,
  selfReflectionCycleStarted,
}: Pick<
  IReviewCycle,
  | 'selfReflectionCycleEnabled'
  | 'selfReviewStartDate'
  | 'selfReviewEndDate'
  | 'selfReflectionCycleStarted'
>): IReviewCycleEventDate[] => {
  if (!selfReflectionCycleEnabled) {
    return [];
  }

  const dates: IReviewCycleEventDate[] = [];
  if (!selfReflectionCycleStarted) {
    dates.push({
      date: selfReviewStartDate,
      types: [ReviewCycleEventType.START_SELF_REVIEWS],
    });
  }

  const firstReminderDate = subBusinessDays(selfReviewEndDate, 2);
  if (isAfter(firstReminderDate, selfReviewStartDate)) {
    dates.push({
      date: firstReminderDate,
      types: [ReviewCycleEventType.SELF_REVIEW_REMINDER],
    });
  }

  dates.push({
    date: selfReviewEndDate,
    types: [ReviewCycleEventType.SELF_REVIEW_DUE_REMINDER],
  });

  const overdueReminderDate = addBusinessDays(selfReviewEndDate, 2);
  dates.push({
    date: overdueReminderDate,
    types: [ReviewCycleEventType.SELF_REVIEW_OVERDUE_REMINDER],
  });

  return dates;
};

export const managerReviewEventDates = ({
  managerReflectionCycleEnabled,
  managerReviewStartDate,
  managerReviewEndDate,
  managerReflectionCycleStarted,
}: Pick<
  IReviewCycle,
  | 'managerReflectionCycleEnabled'
  | 'managerReviewStartDate'
  | 'managerReviewEndDate'
  | 'managerReflectionCycleStarted'
>): IReviewCycleEventDate[] => {
  if (!managerReflectionCycleEnabled) {
    return [];
  }

  const dates: IReviewCycleEventDate[] = [];
  if (!managerReflectionCycleStarted) {
    dates.push({
      date: managerReviewStartDate,
      types: [ReviewCycleEventType.START_MANAGER_REVIEWS],
    });
  }

  const firstReminderDate = subBusinessDays(managerReviewEndDate, 2);
  if (isAfter(firstReminderDate, managerReviewStartDate)) {
    dates.push({
      date: firstReminderDate,
      types: [ReviewCycleEventType.MANAGER_REVIEW_REMINDER],
    });
  }

  dates.push({
    date: managerReviewEndDate,
    types: [ReviewCycleEventType.MANAGER_REVIEW_DUE_REMINDER],
  });

  const overdueReminderDate = addBusinessDays(managerReviewEndDate, 2);
  dates.push({
    date: overdueReminderDate,
    types: [ReviewCycleEventType.MANAGER_REVIEW_OVERDUE_REMINDER],
  });

  return dates;
};

export const releaseEventDates = (
  reviewCycle: IReviewCycle,
): IReviewCycleEventDate[] => {
  const releaseDate = getReleaseDate(reviewCycle);
  return releaseDate
    ? [
        {
          date: releaseDate,
          types: [ReviewCycleEventType.RELEASE_REMINDER],
        },
      ]
    : [];
};

export const getReleaseDate = (reviewCycle: IReviewCycle): Date | null => {
  const possibleEndDates: Date[] = [];
  if (reviewCycle.peerReviewCycleEnabled) {
    possibleEndDates.push(new Date(reviewCycle.peerFeedbackEndDate));
  }

  if (reviewCycle.managerReflectionCycleEnabled) {
    possibleEndDates.push(new Date(reviewCycle.managerReviewEndDate));
  }

  if (possibleEndDates.length === 0) {
    return null;
  }

  return max(possibleEndDates);
};
