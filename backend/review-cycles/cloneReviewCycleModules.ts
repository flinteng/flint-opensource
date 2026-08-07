import { IReviewCycle } from '@shared/review-cycles';
import { addDays, addWeeks, differenceInDays, getDay, nextDay } from 'date-fns';

import { cycleStartDate } from './cycleStartDate';

export const cloneReviewCycleModules = (
  existingCycle: IReviewCycle,
  newCycle: IReviewCycle,
  now = new Date(),
) => {
  // Enable the same modules as the cloned cycle.
  newCycle.peerReviewCycleEnabled = !!existingCycle.peerReviewCycleEnabled;
  newCycle.upwardReviewCycleEnabled = !!existingCycle.upwardReviewCycleEnabled;
  newCycle.selfReflectionCycleEnabled =
    !!existingCycle.selfReflectionCycleEnabled;
  newCycle.managerReflectionCycleEnabled =
    !!existingCycle.managerReflectionCycleEnabled;

  const existingStartDate = cycleStartDate(existingCycle);
  // find next day of week matching existing cycle start date and add 2 weeks
  const newStartDate = addWeeks(nextDay(now, getDay(existingStartDate)), 2);
  const daysBetweenCycles = differenceInDays(newStartDate, existingStartDate);
  // If the existing cycle hasn't started, use the same dates for the new cycle.
  const dayOffset = existingCycle.startedDate ? daysBetweenCycles : 0;

  if (existingCycle.peerReviewCycleEnabled) {
    if (existingCycle.peerSelectionStartDate) {
      newCycle.peerSelectionStartDate = addDays(
        new Date(existingCycle.peerSelectionStartDate),
        dayOffset,
      );
    }
    if (existingCycle.peerSelectionEndDate) {
      newCycle.peerSelectionEndDate = addDays(
        new Date(existingCycle.peerSelectionEndDate),
        dayOffset,
      );
    }
    if (existingCycle.peerApprovalStartDate) {
      newCycle.peerApprovalStartDate = addDays(
        new Date(existingCycle.peerApprovalStartDate),
        dayOffset,
      );
    }
    if (existingCycle.peerApprovalEndDate) {
      newCycle.peerApprovalEndDate = addDays(
        new Date(existingCycle.peerApprovalEndDate),
        dayOffset,
      );
    }
    if (existingCycle.peerFeedbackStartDate) {
      newCycle.peerFeedbackStartDate = addDays(
        new Date(existingCycle.peerFeedbackStartDate),
        dayOffset,
      );
    }
    if (existingCycle.peerFeedbackEndDate) {
      newCycle.peerFeedbackEndDate = addDays(
        new Date(existingCycle.peerFeedbackEndDate),
        dayOffset,
      );
    }
  }

  if (existingCycle.upwardReviewCycleEnabled) {
    if (existingCycle.upwardFeedbackStartDate) {
      newCycle.upwardFeedbackStartDate = addDays(
        new Date(existingCycle.upwardFeedbackStartDate),
        dayOffset,
      );
    }
    if (existingCycle.upwardFeedbackEndDate) {
      newCycle.upwardFeedbackEndDate = addDays(
        new Date(existingCycle.upwardFeedbackEndDate),
        dayOffset,
      );
    }
  }

  if (existingCycle.selfReflectionCycleEnabled) {
    if (existingCycle.selfReviewStartDate) {
      newCycle.selfReviewStartDate = addDays(
        new Date(existingCycle.selfReviewStartDate),
        dayOffset,
      );
    }
    if (existingCycle.selfReviewEndDate) {
      newCycle.selfReviewEndDate = addDays(
        new Date(existingCycle.selfReviewEndDate),
        dayOffset,
      );
    }
  }

  if (existingCycle.managerReflectionCycleEnabled) {
    if (existingCycle.managerReviewStartDate) {
      newCycle.managerReviewStartDate = addDays(
        new Date(existingCycle.managerReviewStartDate),
        dayOffset,
      );
    }
    if (existingCycle.managerReviewEndDate) {
      newCycle.managerReviewEndDate = addDays(
        new Date(existingCycle.managerReviewEndDate),
        dayOffset,
      );
    }
  }

  if (existingCycle.sharedByDate) {
    newCycle.sharedByDate = addDays(existingCycle.sharedByDate, dayOffset);
  }
};
