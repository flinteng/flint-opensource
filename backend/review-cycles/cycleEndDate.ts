import { IReviewCycle } from '@shared/review-cycles';
import { max } from 'date-fns';

export const cycleEndDate = (reviewCycle: IReviewCycle): Date => {
  const enabledEndDates = [
    reviewCycle.peerReviewCycleEnabled && reviewCycle.peerFeedbackEndDate
      ? reviewCycle.peerFeedbackEndDate
      : null,
    reviewCycle.upwardReviewCycleEnabled && reviewCycle.upwardFeedbackEndDate
      ? reviewCycle.upwardFeedbackEndDate
      : null,
    reviewCycle.selfReflectionCycleEnabled && reviewCycle.selfReviewEndDate
      ? reviewCycle.selfReviewEndDate
      : null,
    reviewCycle.managerReflectionCycleEnabled &&
    reviewCycle.managerReviewEndDate
      ? reviewCycle.managerReviewEndDate
      : null,
    reviewCycle.sharedByDate,
  ].filter((d) => !!d);

  return enabledEndDates.length > 0 ? max(enabledEndDates) : null;
};
