import { formatDate } from '@shared/formatDate';
import { productDetails } from '@shared/reflections';
import {
  IReviewCycle,
  IReviewCycleComponentStatus,
  IReviewCycleDashboardRow,
  IReviewCycleStatus,
} from '@shared/review-cycles';
import pluralize from 'pluralize';

export const createReviewCycleStatus = (
  reviewCycle: IReviewCycle,
  dashboardRows: IReviewCycleDashboardRow[],
): IReviewCycleStatus => {
  return {
    peerReview: reviewCycle.peerReviewCycleEnabled
      ? createPeerReviewStatus(reviewCycle, dashboardRows)
      : undefined,
    upwardFeedback: reviewCycle.upwardReviewCycleEnabled
      ? createUpwardFeedbackStatus(reviewCycle, dashboardRows)
      : undefined,
    selfReview: reviewCycle.selfReflectionCycleEnabled
      ? createSelfReviewStatus(reviewCycle, dashboardRows)
      : undefined,
    managerReview: reviewCycle.managerReflectionCycleEnabled
      ? createManagerReviewStatus(reviewCycle, dashboardRows)
      : undefined,
  };
};

const createPeerReviewStatus = (
  reviewCycle: IReviewCycle,
  dashboardRows: IReviewCycleDashboardRow[],
) => {
  const peerReview: IReviewCycleComponentStatus = {
    title: 'Peer feedback',
    startDate: reviewCycle.peerSelectionStartDate,
    endDate: reviewCycle.peerFeedbackEndDate,
  } as any;

  if (reviewCycle.peerReviewFeedbackRequested) {
    let totalRequests = 0;
    let totalReceived = 0;
    for (const row of dashboardRows) {
      totalRequests += row.peersApproved ?? 0;
      totalReceived += row.peerFeedbackReceived ?? 0;
    }

    peerReview.text = `Feedback requests sent on ${formatDate(
      reviewCycle.peerReviewFeedbackRequested,
    )}`;
    peerReview.progressPercent =
      totalRequests === 0
        ? 0
        : Math.round((totalReceived / totalRequests) * 100);
  } else if (reviewCycle.peerReviewCycleStarted) {
    const totalParticipants = dashboardRows.length;
    let totalSelected = 0;
    let totalApproved = 0;
    for (const row of dashboardRows) {
      if (row.peersApproved > 0) {
        totalSelected++;
        totalApproved++;
      } else if (row.peersSelected > 0) {
        totalSelected++;
      }
    }
    peerReview.text = `Peer selection and approval in progress`;
    peerReview.progressPercent =
      totalParticipants === 0
        ? undefined
        : Math.round(
            (100 * (totalSelected + totalApproved)) / (2 * totalParticipants),
          );
  } else {
    peerReview.text = 'Not started';
  }

  return peerReview;
};

const createUpwardFeedbackStatus = (
  reviewCycle: IReviewCycle,
  dashboardRows: IReviewCycleDashboardRow[],
) => {
  const upwardFeedback: IReviewCycleComponentStatus = {
    title: 'Upward feedback',
    startDate: reviewCycle.upwardFeedbackStartDate,
    endDate: reviewCycle.upwardFeedbackEndDate,
  } as any;

  if (reviewCycle.upwardReviewFeedbackRequested) {
    let totalRequests = 0;
    let totalReceived = 0;
    for (const row of dashboardRows) {
      totalRequests += row.approvedReports ?? 0;
      totalReceived += row.upwardFeedbackReceived ?? 0;
    }

    upwardFeedback.text = `Feedback requests sent on ${formatDate(
      reviewCycle.upwardReviewFeedbackRequested,
    )}`;
    upwardFeedback.progressPercent =
      totalRequests === 0
        ? 0
        : Math.round((totalReceived / totalRequests) * 100);
  } else {
    upwardFeedback.text = 'Not started';
  }

  return upwardFeedback;
};

const createSelfReviewStatus = (
  reviewCycle: IReviewCycle,
  dashboardRows: IReviewCycleDashboardRow[],
) => {
  const selfReviewProduct = productDetails(
    reviewCycle.selfReflectionProductName,
  );
  const selfReviewName = `Self ${pluralize(selfReviewProduct.lowerCase)}`;
  const selfReview: IReviewCycleComponentStatus = {
    title: selfReviewName,
    startDate: reviewCycle.selfReviewStartDate,
    endDate: reviewCycle.selfReviewEndDate,
  } as any;

  if (reviewCycle.selfReflectionCycleStarted) {
    let totalRequests = 0;
    let totalReceived = 0;
    for (const row of dashboardRows) {
      totalRequests += row.selfReflectionSent ? 1 : 0;
      totalReceived += row.selfReflectionCompleted ? 1 : 0;
    }

    selfReview.progressPercent =
      totalRequests === 0
        ? undefined
        : Math.round((totalReceived / totalRequests) * 100);
  } else {
    selfReview.text = 'Not started';
  }
  return selfReview;
};

const createManagerReviewStatus = (
  reviewCycle: IReviewCycle,
  dashboardRows: IReviewCycleDashboardRow[],
) => {
  const managerReviewProduct = productDetails(
    reviewCycle.managerReviewProductName,
  );
  const managerReview: IReviewCycleComponentStatus = {
    title: `Manager ${pluralize(managerReviewProduct.lowerCase)}`,
    startDate: reviewCycle.managerReviewStartDate,
    endDate: reviewCycle.managerReviewEndDate,
  } as any;
  if (reviewCycle.managerReflectionCycleStarted) {
    let totalRequests = 0;
    let totalReceived = 0;
    for (const row of dashboardRows) {
      totalRequests += row.managerReflectionSent ? 1 : 0;
      totalReceived += row.managerReflectionCompleted ? 1 : 0;
    }

    managerReview.progressPercent =
      totalRequests === 0
        ? undefined
        : Math.round((totalReceived / totalRequests) * 100);
  } else {
    managerReview.text = 'Not started';
  }

  return managerReview;
};
