import { UsergroupAddOutlined } from '@ant-design/icons';
import { IOrganization } from '@shared/types';
import { Button } from 'antd';
import React, { useState } from 'react';

import { AddOrganizationModal } from './AddOrganizationModal';

interface Props {
  onAdd: (organization: IOrganization) => void;
}

export const AddOrganizationButton: React.FC<Props> = ({ onAdd }) => {
  const [open, setOpen] = useState(false);

  const showModal = () => {
    setOpen(true);
  };

  const handleCancel = () => {
    setOpen(false);
  };

  const handleAdded = (organization: IOrganization) => {
    onAdd(organization);
    setOpen(false);
  };

  return (
    <>
      <Button type="default" onClick={showModal}>
        <UsergroupAddOutlined /> Add Organization
      </Button>
      <AddOrganizationModal
        open={open}
        onAdd={handleAdded}
        onCancel={handleCancel}
      />
    </>
  );
};
