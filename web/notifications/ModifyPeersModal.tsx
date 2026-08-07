import { IPeerReview, PeerReviewToken } from '@shared/review-cycles';
import { OrganizationToken, UserMapItem, UserToken } from '@shared/types';
import { post } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { SelectUsers } from '@web/components/users/SelectUsers';
import { Modal, Skeleton, message } from 'antd';
import React, { useEffect, useState } from 'react';

export const ModifyPeersModal: React.FC<{
  onCancel: () => void;
  onSave: () => void;
  organizationToken: OrganizationToken;
  peerReviewFeedbackRequested?: boolean;
  peerReviewToken: PeerReviewToken;
  user: UserMapItem;
}> = ({
  onSave,
  onCancel,
  organizationToken,
  peerReviewFeedbackRequested,
  peerReviewToken,
  user,
}) => {
  const { data: peerReview, mutate: reloadPeerReview } = useApi<IPeerReview>(
    `/peer-reviews/${peerReviewToken}`,
  );
  const [approvedPeers, setApprovedPeers] = useState<UserToken[]>([]);
  const [isSaving, setIsSaving] = React.useState(false);
  const initialPeers = peerReview?.approvedPeers;
  useEffect(() => {
    if (initialPeers) {
      const initialPeerTokens = initialPeers.map((peer) => peer.token);
      setApprovedPeers(initialPeerTokens);
    }
  }, [initialPeers]);

  const handleOk = async () => {
    setIsSaving(true);

    try {
      await post<{ approvedPeers: UserToken[] }>(
        `/peer-reviews/${peerReviewToken}/modifyPeers`,
        { approvedPeers },
      );
      void message.success('Success');
      void reloadPeerReview();
      onSave();
    } catch (error) {
      void message.error('Failed to modify peers');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setIsSaving(false);
  };

  const handleUsersSelected = (userTokens: UserToken[]) => {
    setApprovedPeers(userTokens);
  };

  return (
    <Modal
      title="Modify Peer Selection"
      open={true}
      onOk={() => {
        void handleOk();
      }}
      afterClose={handleClose}
      confirmLoading={isSaving}
      onCancel={onCancel}
      width="500px"
      okText="Submit"
      okButtonProps={{
        loading: !peerReview,
        disabled: approvedPeers.length === 0,
      }}
    >
      {peerReviewFeedbackRequested && (
        <div
          style={{
            background: '#fffbe6',
            border: '1px solid #ffe58f',
            borderRadius: 6,
            color: '#614700',
            marginBottom: 16,
            padding: '10px 14px',
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 500,
              lineHeight: 1.6,
              marginBottom: 6,
            }}
          >
            Note: Peer feedback requests have already been sent.
          </div>
          <ul
            style={{
              fontSize: 13,
              lineHeight: 1.6,
              margin: 0,
              paddingLeft: 18,
            }}
          >
            <li>Any new peers will be sent a feedback request immediately.</li>
            <li>Any peers removed will no longer be able to give feedback.</li>
            <li>Peers that have already given feedback cannot be removed.</li>
          </ul>
        </div>
      )}
      {peerReview ? (
        <SelectUsers
          style={{ width: '100%' }}
          organizationToken={organizationToken}
          onChange={handleUsersSelected}
          initialUsers={initialPeers}
          hideUsers={[user.token]}
        />
      ) : (
        <Skeleton />
      )}
    </Modal>
  );
};
