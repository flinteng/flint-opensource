import { DeleteOutlined } from '@ant-design/icons';
import { ISlackAccess } from '@shared/types';
import { del } from '@web/common/api';
import { MenuRow } from '@web/components/MenuRow';
import { Spacer } from '@web/components/layout';
import { Popconfirm, message } from 'antd';
import React from 'react';

export const UnlinkSlackAccessButton: React.FC<{
  slackAccess: ISlackAccess;
  onDelete: () => void;
}> = ({ slackAccess, onDelete }) => {
  const [isDeleting, setIsDeleting] = React.useState(false);

  const handleClick = async () => {
    if (isDeleting) {
      return;
    }
    setIsDeleting(true);
    try {
      await del(`/slack/${slackAccess.organizationToken}/install`);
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
      title={'Are you sure you want to unlink slack from this organization?'}
      onConfirm={handleClick}
    >
      <MenuRow>
        <DeleteOutlined />
        <Spacer size={10} />
        Unlink Slack
      </MenuRow>
    </Popconfirm>
  );
};
