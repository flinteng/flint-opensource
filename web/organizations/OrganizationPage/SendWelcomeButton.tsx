import { MailOutlined } from '@ant-design/icons';
import { sendWelcome } from '@client/OneOnOnesClient';
import { OrganizationToken } from '@shared/types';
import { MenuRow } from '@web/components/MenuRow';
import { Spacer } from '@web/components/layout';
import { Popconfirm, message } from 'antd';
import React from 'react';

export const SendWelcomeButton: React.FC<{
  organizationToken: OrganizationToken;
  disabled: boolean;
}> = ({ organizationToken, disabled }) => {
  const [isUpdating, setIsUpdating] = React.useState(false);

  const handleClick = async () => {
    if (isUpdating) {
      return;
    }
    setIsUpdating(true);
    try {
      await sendWelcome(organizationToken);
      void message.success('Success');
    } catch (error) {
      console.error(error);
      void message.error('Failed');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Popconfirm
      title={
        'Are you sure you want to send a welcome message to all users in this organization?'
      }
      onConfirm={handleClick}
      disabled={disabled}
    >
      <MenuRow>
        <MailOutlined />
        <Spacer size={10} />
        Send Welcome
      </MenuRow>
    </Popconfirm>
  );
};
