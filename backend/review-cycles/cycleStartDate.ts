import { IReviewCycle } from '@shared/review-cycles';
import { min } from 'date-fns';

export const cycleStartDate = (reviewCycle: IReviewCycle): Date | null => {
  const enabledStartDates = [
    reviewCycle.peerReviewCycleEnabled && reviewCycle.peerSelectionStartDate
      ? new Date(reviewCycle.peerSelectionStartDate)
      : null,
    reviewCycle.upwardReviewCycleEnabled && reviewCycle.upwardFeedbackStartDate
      ? new Date(reviewCycle.upwardFeedbackStartDate)
      : null,
    reviewCycle.selfReflectionCycleEnabled && reviewCycle.selfReviewStartDate
      ? new Date(reviewCycle.selfReviewStartDate)
      : null,
    reviewCycle.managerReflectionCycleEnabled &&
    reviewCycle.managerReviewStartDate
      ? new Date(reviewCycle.managerReviewStartDate)
      : null,
  ].filter((d) => !!d);

  return enabledStartDates.length > 0 ? min(enabledStartDates) : null;
};
