import { formatDate } from '@shared/formatDate';
import { IReviewCycle } from '@shared/review-cycles';

import { cycleEndDate } from './cycleEndDate';
import { cycleStartDate } from './cycleStartDate';

export const shortDateRangeFormat = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
});
export const longDateRangeFormat = new Intl.DateTimeFormat('en', {
  month: 'long',
  day: 'numeric',
});

export const summarizeReviewCycleSchedule = (
  reviewCycle: IReviewCycle,
  suppressPeerSelection: boolean,
) => {
  const startDate = cycleStartDate(reviewCycle);
  const endDate = cycleEndDate(reviewCycle);
  const reviewCycleRange = longDateFormatRange(startDate, endDate);
  const peerReviewStartDate = suppressPeerSelection
    ? reviewCycle.peerFeedbackStartDate
    : reviewCycle.peerSelectionStartDate;
  const peerReviewRange = shortDateFormatRange(
    peerReviewStartDate,
    reviewCycle.peerFeedbackEndDate,
  );
  const peerSelectionRange = shortDateFormatRange(
    reviewCycle.peerSelectionStartDate,
    reviewCycle.peerSelectionEndDate,
  );
  const peerApprovalRange = shortDateFormatRange(
    reviewCycle.peerApprovalStartDate,
    reviewCycle.peerApprovalEndDate,
  );
  const peerFeedbackRange = shortDateFormatRange(
    reviewCycle.peerFeedbackStartDate,
    reviewCycle.peerFeedbackEndDate,
  );
  const upwardFeedbackRange = shortDateFormatRange(
    reviewCycle.upwardFeedbackStartDate,
    reviewCycle.upwardFeedbackEndDate,
  );
  const selfReviewRange = shortDateFormatRange(
    reviewCycle.selfReviewStartDate,
    reviewCycle.selfReviewEndDate,
  );
  const managerReviewRange = shortDateFormatRange(
    reviewCycle.managerReviewStartDate,
    reviewCycle.managerReviewEndDate,
  );
  return {
    reviewCycleRange,
    peerReviewRange,
    peerSelectionRange,
    peerApprovalRange,
    peerFeedbackRange,
    upwardFeedbackRange,
    selfReviewRange,
    managerReviewRange,
    sharedBy: reviewCycle.sharedByDate
      ? formatDate(reviewCycle.sharedByDate)
      : undefined,
  };
};

const longDateFormatRange = (start: Date, end: Date): string | null => {
  return start && end ? longDateRangeFormat.formatRange(start, end) : null;
};

const shortDateFormatRange = (start: Date, end: Date): string | null => {
  return start && end ? shortDateRangeFormat.formatRange(start, end) : null;
};
