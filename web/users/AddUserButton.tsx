import { UserAddOutlined } from '@ant-design/icons';
import { IUser, OrganizationToken } from '@shared/types';
import { useAuth } from '@web/auth/useAuth';
import { Button } from 'antd';
import React, { useState } from 'react';

import { AddUserModal } from './AddUserModal';

interface Props {
  onUserAdded: (user: IUser) => void;
  organizationToken: OrganizationToken | null;
}

export const AddUserButton: React.FC<Props> = ({
  onUserAdded,
  organizationToken,
}) => {
  const { isSuper } = useAuth();
  const [open, setOpen] = useState(false);

  const showModal = () => {
    setOpen(true);
  };

  const handleCancel = () => {
    setOpen(false);
  };

  const handleUserAdded = (user: IUser) => {
    onUserAdded(user);
    setOpen(false);
  };

  return (
    <>
      <Button
        type="default"
        onClick={showModal}
        disabled={isSuper && organizationToken === null}
      >
        <UserAddOutlined /> Add User
      </Button>
      <AddUserModal
        open={open}
        organizationToken={organizationToken}
        onAdd={handleUserAdded}
        onCancel={handleCancel}
      />
    </>
  );
};
