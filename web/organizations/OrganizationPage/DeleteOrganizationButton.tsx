import { DeleteOutlined } from '@ant-design/icons';
import { OrganizationToken } from '@shared/types';
import { del } from '@web/common/api';
import { ConfirmTitle } from '@web/components/ConfirmButton';
import { MenuRow } from '@web/components/MenuRow';
import { Spacer } from '@web/components/layout';
import { Popconfirm, message } from 'antd';
import * as React from 'react';

export const DeleteOrganizationButton: React.FC<{
  organizationToken: OrganizationToken;
  onDelete: () => void;
  disabled?: boolean;
}> = ({ organizationToken, onDelete, disabled }) => {
  const [isDeleting, setIsDeleting] = React.useState(false);

  const handleClick = async () => {
    if (isDeleting) return;

    setIsDeleting(true);
    try {
      await del(`/organizations/${organizationToken}`);
      void message.success('Success');
      onDelete();
    } catch (error) {
      console.error(error);
      void message.error('Failed');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Popconfirm
      title={
        <ConfirmTitle
          title="Are you sure?"
          description="Deleting this organization will soft delete all users and they will no longer have access to Flint."
        />
      }
      onConfirm={handleClick}
      disabled={disabled}
    >
      <MenuRow>
        <DeleteOutlined />
        <Spacer size={10} /> Delete Organization
      </MenuRow>
    </Popconfirm>
  );
};
