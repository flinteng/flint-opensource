import { PeerReviewToken } from '@shared/review-cycles';
import { post } from '@web/common/api';

export function mockPeersSelected(peerReviewToken: PeerReviewToken) {
  return post<{}>(
    `/peer-reviews-internal/${peerReviewToken}/mockPeersSelected`,
  );
}

export function mockPeersApproved(peerReviewToken: PeerReviewToken) {
  return post<{}>(
    `/peer-reviews-internal/${peerReviewToken}/mockPeersApproved`,
  );
}

export function mockPeerFeedback(peerReviewToken: PeerReviewToken) {
  return post<{}>(`/peer-reviews-internal/${peerReviewToken}/mockPeerFeedback`);
}
