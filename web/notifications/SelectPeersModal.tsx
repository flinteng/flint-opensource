import { PeerReviewToken } from '@shared/review-cycles';
import { OrganizationToken, UserMapItem, UserToken } from '@shared/types';
import { post } from '@web/common/api';
import { SelectUsers } from '@web/components/users/SelectUsers';
import { Modal, message } from 'antd';
import React, { useState } from 'react';

export const SelectPeersModal: React.FC<{
  onCancel: () => void;
  onSave: () => void;
  organizationToken: OrganizationToken;
  peerReviewToken: PeerReviewToken;
  user?: UserMapItem;
  maxPeersPerParticipant: number;
}> = ({
  onSave,
  onCancel,
  organizationToken,
  peerReviewToken,
  user,
  maxPeersPerParticipant,
}) => {
  const [selectedPeers, setSelectedPeers] = useState<UserToken[]>([]);
  const [isSaving, setIsSaving] = React.useState(false);

  const save = async () => {
    setIsSaving(true);

    try {
      await post<{ selectedPeers: UserToken[] }>(
        `/peer-reviews/${peerReviewToken}/selectedPeers`,
        { selectedPeers },
      );
      void message.success('Success');
      onSave();
    } catch (error) {
      void message.error(error.displayMessage ?? 'Error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOk = () => {
    if (selectedPeers.length === 1 && maxPeersPerParticipant !== 1) {
      Modal.confirm({
        icon: null,
        width: 440,
        title: 'One peer selected',
        content: `Have you selected all peers to provide feedback? You won't be able to make changes after saving.`,
        okText: 'Save',
        cancelText: 'Go back',
        onOk: save,
      });
    } else {
      void save();
    }
  };

  const handleClose = () => {
    setIsSaving(false);
  };

  const handleUsersSelected = (userTokens: UserToken[]) => {
    setSelectedPeers(userTokens);
  };

  const title =
    `Select Peers` +
    (maxPeersPerParticipant > 0 ? ` (${maxPeersPerParticipant} max)` : ``);

  return (
    <Modal
      title={title}
      open={true}
      onOk={handleOk}
      afterClose={handleClose}
      confirmLoading={isSaving}
      onCancel={onCancel}
      width="440px"
      okText="Save"
      okButtonProps={{
        disabled: selectedPeers.length === 0,
      }}
    >
      <p style={{ marginBottom: 12 }}>
        Enter the names of peers to provide feedback.
      </p>
      <SelectUsers
        style={{ width: '100%' }}
        organizationToken={organizationToken}
        onChange={handleUsersSelected}
        hideUsers={[user.token]}
      />
    </Modal>
  );
};
