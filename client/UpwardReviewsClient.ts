import { UpwardReviewToken } from '@shared/review-cycles';
import { UserToken } from '@shared/types';
import { post } from '@web/common/api';

export function createUpwardReview(userToken: UserToken) {
  return post<{}>(`/upward-reviews/${userToken}/new`);
}

export function approveUpwardReviewReports(
  upwardReviewToken: UpwardReviewToken,
  approvedReportsTokens: UserToken[],
) {
  return post<{ approvedReports: `u_${string}`[] }>(
    `/upward-reviews/${upwardReviewToken}/approvedReports`,
    { approvedReports: approvedReportsTokens },
  );
}
