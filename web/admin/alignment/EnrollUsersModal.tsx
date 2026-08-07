import { addEnrolledUsers } from '@client/AlignmentClient';
import { UserToken } from '@shared/types';
import { useAuth } from '@web/auth/useAuth';
import { Column, Row } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { SelectUser } from '@web/components/users/SelectUser';
import { Modal, message } from 'antd';
import Checkbox from 'rc-checkbox';
import React, { useState } from 'react';

export const EnrollUsersModal: React.FC<{
  onCancel: () => void;
  onSave: () => void;
}> = ({ onSave, onCancel }) => {
  const { user } = useAuth();
  const [enrollUser, setEnrollUser] = useState<UserToken | null>(null);
  const [includeTeam, setIncludeTeam] = useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const handleOk = async () => {
    if (!user) {
      return;
    }

    setIsSaving(true);

    try {
      await addEnrolledUsers(enrollUser, includeTeam);
      void message.success('Success');
      onSave();
    } catch (error) {
      void message.error('Failed to participants');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setIsSaving(false);
  };

  const handleUsersSelected = (userToken: UserToken) => {
    setEnrollUser(userToken);
  };

  return (
    <Modal
      title="Enroll Users"
      open={true}
      onOk={() => {
        void handleOk();
      }}
      afterClose={handleClose}
      confirmLoading={isSaving}
      onCancel={onCancel}
      width="400px"
      okText="Add"
    >
      <Column gap={12}>
        <Text>
          Select someone to enroll in your continuous alignment program.
        </Text>
        <SelectUser
          style={{ width: '100%' }}
          organizationToken={user.organizationToken}
          onChange={handleUsersSelected}
        />
        <Row gap={12}>
          <Checkbox
            checked={includeTeam}
            onChange={() => {
              setIncludeTeam(!includeTeam);
            }}
          />
          <Text>Also add their team</Text>
        </Row>
      </Column>
    </Modal>
  );
};
