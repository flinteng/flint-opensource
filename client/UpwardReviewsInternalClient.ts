import { UpwardReviewToken } from '@shared/review-cycles';
import { post } from '@web/common/api';

export function mockUpwardReviewReportsApproved(
  upwardReviewToken: UpwardReviewToken,
) {
  return post<{}>(
    `/upward-reviews-internal/${upwardReviewToken}/mockReportsApproved`,
  );
}

export function mockUpwardReviewFeedback(upwardReviewToken: UpwardReviewToken) {
  return post<{}>(
    `/upward-reviews-internal/${upwardReviewToken}/mockUpwardFeedback`,
  );
}
