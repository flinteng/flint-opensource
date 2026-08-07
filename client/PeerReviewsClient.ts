import { PeerReviewToken } from '@shared/review-cycles';
import { UserToken } from '@shared/types';
import { post } from '@web/common/api';

export function createNewReview(userToken: UserToken) {
  return post<{}>(`/peer-reviews/${userToken}/new`);
}

export function selectPeers(
  peerReviewToken: PeerReviewToken,
  selectedPeerTokens: UserToken[],
) {
  return post<{ selectedPeers: `u_${string}`[] }>(
    `/peer-reviews/${peerReviewToken}/selectedPeers`,
    { selectedPeers: selectedPeerTokens },
  );
}

export function approvePeers(
  peerReviewToken: PeerReviewToken,
  approvedPeerTokens: UserToken[],
) {
  return post<{ approvedPeers: `u_${string}`[] }>(
    `/peer-reviews/${peerReviewToken}/approvedPeers`,
    { approvedPeers: approvedPeerTokens },
  );
}

export function modifyPeers(
  peerReviewToken: PeerReviewToken,
  approvedPeerTokens: UserToken[],
) {
  return post<{ approvedPeers: `u_${string}`[] }>(
    `/peer-reviews/${peerReviewToken}/modifyPeers`,
    { approvedPeers: approvedPeerTokens },
  );
}
